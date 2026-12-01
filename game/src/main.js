// main.js — ASHEN ISLE boot, game loop, rendering, input, gathering, building,
// day/night cycle, and deterministic ?shot= staging for screenshots.
(function () {
  "use strict";
  var SEED = 1337;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var params = new URLSearchParams(window.location.search);
  var shotMode = params.get("shot") || "";
  var seed = shotMode ? SEED : (parseInt(params.get("seed") || "", 10) || (SEED + Math.floor(Math.random() * 9000)));
  var rand = World.mulberry32(seed);

  var DAY_LENGTH = 120; // seconds per full day (75 day / 45 night)
  var game = {
    world: null, player: null, inventory: Items.newInventory(),
    wolves: [], fires: [], walls: [], torches: [],
    day: 1, time: 0.33, // fraction of the day (0..1); 0.33 = 08:00
    isNight: false, score: 0, state: "title", // title | playing | paused | over
    camX: 0, camY: 0, shake: 0, flash: 0,
    floats: [], particles: [], gather: null, wolvesAlive: 0,
    clockText: "08:00", keys: {}, mouse: { x: 0, y: 0, down: false },
    selectSlot: selectSlot, tryBuild: tryBuild
  };
  var nightAnnounced = false, dawnAnnounced = false;

  function newRun() {
    game.world = World.makeWorld(seed);
    game.player = Player.makePlayer(game.world.cx, game.world.cy + 180);
    game.inventory = Items.newInventory();
    game.wolves = []; game.fires = []; game.walls = []; game.torches = [];
    game.day = 1; game.time = 0.33; game.score = 0;
    game.floats = []; game.particles = []; game.gather = null;
    game.state = "playing"; game.shake = 0; game.flash = 0;
    nightAnnounced = false; dawnAnnounced = false;
    UI.show("title", false); UI.show("gameover", false); UI.show("pause-screen", false);
    UI.show("hud", true); UI.show("build-menu", false); UI.show("help-panel", false);
    UI.showMessage("Day 1 — gather wood, stone and berries before dark!");
  }
  function addFloat(x, y, text, color) {
    game.floats.push({ x: x, y: y, text: text, color: color || "#ffe9a8", life: 1.4 });
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < (n || 10); i++) {
      var a = rand() * 6.28, s = 30 + rand() * 90;
      game.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.5 + rand() * 0.4, color: color });
    }
  }
  function selectSlot(i) { game.player.selected = i; UI.renderHUD(game); }
  function nearestNode(list, wx, wy, maxD) {
    var best = null, bestD = maxD;
    for (var i = 0; i < list.length; i++) {
      var d = Math.hypot(list[i].x - wx, list[i].y - wy);
      if (d < bestD) { bestD = d; best = list[i]; }
    }
    return best;
  }
  function tryBuild(id) {
    var recipe = null;
    Items.RECIPES.forEach(function (r) { if (r.id === id) recipe = r; });
    if (!recipe) return;
    var p = game.player;
    if (id === "torch" || id === "club") {
      if (!Items.canAfford(game.inventory, recipe.cost)) { UI.showMessage("Not enough materials!"); return; }
      Items.pay(game.inventory, recipe.cost);
      Items.add(game.inventory, id === "torch" ? "torch" : "club", 1);
      AudioFX.build(); UI.showMessage(recipe.name + " crafted!");
      UI.renderBuildMenu(game); UI.renderHUD(game); return;
    }
    if (!Items.canAfford(game.inventory, recipe.cost)) { UI.showMessage("Not enough materials!"); return; }
    Items.pay(game.inventory, recipe.cost);
    var px = p.x + p.facing * 46, py = p.y + 30;
    if (id === "campfire") { game.fires.push({ x: px, y: py, lit: true, flicker: 0 }); addFloat(px, py - 30, "🔥 Campfire built!"); }
    else { game.walls.push({ x: px, y: py, hp: 40 }); addFloat(px, py - 30, "🪵 Wall built!"); }
    AudioFX.build(); burst(px, py, "#ffd34d", 14);
    UI.renderBuildMenu(game); UI.renderHUD(game);
  }
  function cookAtFire() {
    var p = game.player;
    for (var i = 0; i < game.fires.length; i++) {
      if (Math.hypot(game.fires[i].x - p.x, game.fires[i].y - p.y) < 110) {
        if (game.inventory.meat > 0) {
          game.inventory.meat--; Items.add(game.inventory, "cooked", 1);
          AudioFX.cook(); UI.showMessage("Cooked meat over the fire! 🍖");
          UI.renderHUD(game); return true;
        }
        UI.showMessage("No raw meat to cook. Wolves drop meat at night.");
        return true;
      }
    }
    return false;
  }

  // ---- input ---------------------------------------------------------------
  window.addEventListener("keydown", function (e) {
    game.keys[e.code] = true;
    if (e.code === "KeyP" && (game.state === "playing" || game.state === "paused")) togglePause();
    if (e.code === "KeyB" && game.state === "playing") {
      var open = UI.$("build-menu").classList.contains("hidden");
      UI.show("build-menu", open); if (open) UI.renderBuildMenu(game);
    }
    if (e.code === "KeyH") UI.show("help-panel", UI.$("help-panel").classList.contains("hidden"));
    if (e.code === "KeyE" && game.state === "playing") {
      if (!cookAtFire()) UI.showMessage(Player.eat(game.player, game.inventory));
      UI.renderHUD(game);
    }
    if (e.code === "KeyM") { var m = AudioFX.toggleMute(); UI.showMessage(m ? "Sound off" : "Sound on"); }
    if (/^Digit[1-8]$/.test(e.code)) selectSlot(parseInt(e.code.slice(5), 10) - 1);
    if (e.code === "Escape") { UI.show("build-menu", false); UI.show("help-panel", false); }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
  });
  window.addEventListener("keyup", function (e) { game.keys[e.code] = false; });
  canvas.addEventListener("mousemove", function (e) {
    var r = canvas.getBoundingClientRect();
    game.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    game.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("mousedown", function (e) {
    AudioFX.unlock();
    if (game.state !== "playing") return;
    var wx = game.mouse.x + game.camX, wy = game.mouse.y + game.camY;
    var p = game.player;
    // Attack wolves in range first.
    if (p.attackCd <= 0) {
      p.attackCd = 0.4;
      var dmg = Player.attackDamage(game.inventory);
      if (Enemies.attackWolves(game.wolves, wx, wy, dmg)) {
        AudioFX.hit(); burst(wx, wy, "#ff5e4d", 8);
        var dead = game.wolves.filter(function (w) { return w.dead; });
        dead.forEach(function (w) { if (!w.looted) { w.looted = true; Items.add(game.inventory, "meat", 1); addFloat(w.x, w.y - 20, "+1 Raw Meat 🥩"); } });
        UI.renderHUD(game); return;
      }
    }
    // Gather: nearest node within reach.
    var tree = nearestNode(game.world.trees, wx, wy, 100);
    var rock = nearestNode(game.world.rocks, wx, wy, 100);
    var bush = nearestNode(game.world.bushes, wx, wy, 100);
    var target = null, kind = "";
    [[tree, "tree"], [rock, "rock"], [bush, "bush"]].forEach(function (pair) {
      if (pair[0] && (!target || Math.hypot(pair[0].x - wx, pair[0].y - wy) < Math.hypot(target.x - wx, target.y - wy))) {
        target = pair[0]; kind = pair[1];
      }
    });
    if (target && Math.hypot(target.x - p.x, target.y - p.y) < 130) {
      game.gather = { node: target, kind: kind, t: 0, need: kind === "bush" ? 0.4 : 0.55 };
    }
  });
  function finishGather(g) {
    var n = g.node;
    if (g.kind === "tree") {
      Items.add(game.inventory, "wood", 1); addFloat(n.x, n.y - 40, "+1 Wood 🪵"); AudioFX.chop();
      burst(n.x, n.y, "#8a5a2b", 8); n.hp--;
      if (n.hp <= 0) { game.world.trees.splice(game.world.trees.indexOf(n), 1); addFloat(n.x, n.y, "Tree felled!"); }
    } else if (g.kind === "rock") {
      Items.add(game.inventory, "stone", 1); addFloat(n.x, n.y - 30, "+1 Stone 🪨"); AudioFX.mine();
      burst(n.x, n.y, "#9aa5ad", 8); n.hp--;
      if (n.hp <= 0) game.world.rocks.splice(game.world.rocks.indexOf(n), 1);
    } else {
      Items.add(game.inventory, "berry", 2); Items.add(game.inventory, "fiber", 1);
      addFloat(n.x, n.y - 30, "+2 Berries 🫐 +1 Fiber"); AudioFX.pickup();
      burst(n.x, n.y, "#7ec850", 8); n.hp--;
      if (n.hp <= 0) game.world.bushes.splice(game.world.bushes.indexOf(n), 1);
    }
    UI.renderHUD(game);
  }

  function togglePause() {
    if (game.state === "playing") { game.state = "paused"; UI.show("pause-screen", true); }
    else if (game.state === "paused") { game.state = "playing"; UI.show("pause-screen", false); }
  }
  function gameOver() {
    game.state = "over";
    game.score = (game.day - 1) * 100 + game.fires.length * 25 + game.walls.length * 15 +
      game.inventory.wood + game.inventory.stone + game.inventory.berry * 2;
    UI.$("final-stats").textContent = "You survived " + game.day + " day" + (game.day > 1 ? "s" : "") +
      " · Score " + game.score + " · Wolves slain: " + game.wolves.filter(function (w) { return w.dead; }).length;
    UI.show("gameover", true); UI.show("hud", false); AudioFX.gameover();
  }

  // ---- day/night + spawning -------------------------------------------------
  function updateTime(dt) {
    // In ?shot= staging the time of day is frozen so screenshots are deterministic.
    if (!shotMode) game.time += dt / DAY_LENGTH;
    if (!shotMode && game.time >= 1) { game.time -= 1; game.day++; UI.showMessage("☀ Day " + game.day + " dawns. You survived the night!"); AudioFX.dawn(); nightAnnounced = false; dawnAnnounced = false; }
    var t = game.time; // 0..1, day 0.05..0.62, night otherwise
    var wasNight = game.isNight;
    game.isNight = t > 0.62 || t < 0.05;
    game.clockText = clockString(t);
    if (game.isNight && !wasNight && !nightAnnounced) {
      nightAnnounced = true; dawnAnnounced = false;
      UI.showMessage("🌙 Night falls — wolves are coming. Stay near the fire!");
      AudioFX.night();
    }
    if (!game.isNight && wasNight) dawnAnnounced = true;
    // Wolf spawning at night, capped by day (not in staged screenshots).
    if (game.isNight && !shotMode) {
      var alive = game.wolves.filter(function (w) { return !w.dead; }).length;
      var cap = Math.min(2 + game.day, 6);
      if (alive < cap && rand() < dt * 0.25) {
        game.wolves.push(Enemies.spawnWolf(game.world, game.player, rand));
        UI.showMessage("🐺 A wolf howls in the dark…");
      }
    }
    game.wolvesAlive = game.wolves.filter(function (w) { return !w.dead; }).length;
    game.score = (game.day - 1) * 100 + game.fires.length * 25 + game.walls.length * 15;
  }
  function clockString(t) {
    var h = Math.floor(t * 24), m = Math.floor((t * 24 - h) * 60);
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  // ---- update ----------------------------------------------------------------
  function update(dt) {
    if (game.state !== "playing") return;
    Player.update(game.player, game.keys, dt, game.world);
    updateTime(dt);
    if (game.gather) {
      var g = game.gather; g.t += dt;
      if (g.t >= g.need) { finishGather(g); game.gather = null; }
    }
    var bite = Enemies.update(game.wolves, game.player, game.fires, game.world, dt, rand);
    if (bite && bite.bitten) { game.shake = 9; game.flash = 0.9; UI.renderHUD(game); }
    game.wolves = game.wolves.filter(function (w) { return !w.dead || !w.looted || game.wolvesAlive > 0; });
    game.wolves = game.wolves.filter(function (w, i) { return !w.dead || (Date.now() - (w.diedAt || 0)) < 60000; });
    game.wolves.forEach(function (w) { if (w.dead && !w.diedAt) w.diedAt = Date.now(); });
    game.fires.forEach(function (f) { f.flicker += dt * 6; });
    game.floats.forEach(function (f) { f.y -= dt * 34; f.life -= dt; });
    game.floats = game.floats.filter(function (f) { return f.life > 0; });
    game.particles.forEach(function (pt) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; });
    game.particles = game.particles.filter(function (pt) { return pt.life > 0; });
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 26);
    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.6);
    // Camera follows player.
    game.camX = Math.max(0, Math.min(game.world.W - canvas.width, game.player.x - canvas.width / 2));
    game.camY = Math.max(0, Math.min(game.world.H - canvas.height, game.player.y - canvas.height / 2));
    if (game.player.dead) gameOver();
    UI.renderHUD(game);
  }

  // ---- rendering ---------------------------------------------------------------
  function drawTree(x, y, kind, sway, t) {
    var s = Math.sin(t * 1.2 + sway) * 2;
    ctx.fillStyle = "#6b4423"; ctx.fillRect(x - 5, y - 6, 10, 26);
    ctx.fillStyle = kind === "pine" ? "#1d5c2e" : "#2e7d32";
    ctx.beginPath(); ctx.moveTo(x + s, y - 58); ctx.lineTo(x - 26 + s, y - 8); ctx.lineTo(x + 26 + s, y - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = kind === "pine" ? "#2e7d32" : "#43a047";
    ctx.beginPath(); ctx.moveTo(x + s, y - 78); ctx.lineTo(x - 18 + s, y - 38); ctx.lineTo(x + 18 + s, y - 38); ctx.closePath(); ctx.fill();
    if (kind === "oak") { ctx.fillStyle = "#66bb6a"; ctx.beginPath(); ctx.arc(x - 12 + s, y - 46, 9, 0, 6.29); ctx.arc(x + 12 + s, y - 50, 8, 0, 6.29); ctx.fill(); }
  }
  function render(t) {
    var w = game.world, p = game.player;
    ctx.save();
    if (game.shake > 0) ctx.translate((rand() - 0.5) * game.shake, (rand() - 0.5) * game.shake);
    var cx = game.camX, cy = game.camY;
    // Sky-tinted ground: draw terrain in world space.
    ctx.fillStyle = "#3d8b40"; ctx.fillRect(-20, -20, canvas.width + 40, canvas.height + 40);
    // Grass texture dots + beach + water, drawn per visible tile.
    var tile = 90;
    for (var gx = Math.floor(cx / tile) * tile; gx < cx + canvas.width + tile; gx += tile) {
      for (var gy = Math.floor(cy / tile) * tile; gy < cy + canvas.height + tile; gy += tile) {
        var sx = gx - cx, sy = gy - cy;
        var midX = gx + tile / 2, midY = gy + tile / 2;
        if (w.isWater(midX, midY)) { ctx.fillStyle = "#2b6cb0"; ctx.fillRect(sx, sy, tile, tile); }
        else if (w.isBeach(midX, midY)) { ctx.fillStyle = "#e3cd96"; ctx.fillRect(sx, sy, tile, tile); }
        else { ctx.fillStyle = ((gx / tile + gy / tile) % 2 === 0) ? "#3e8c41" : "#3b8740"; ctx.fillRect(sx, sy, tile, tile); }
      }
    }
    // Pond.
    ctx.fillStyle = "#2f7fc4";
    ctx.beginPath(); ctx.ellipse(w.pond.x - cx, w.pond.y - cy, w.pond.rx, w.pond.ry, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.beginPath(); ctx.ellipse(w.pond.x - cx - 30, w.pond.y - cy - 20, 60, 22, 0, 0, 6.29); ctx.fill();
    // Flowers.
    w.flowers.forEach(function (f) {
      if (f.x < cx - 20 || f.x > cx + canvas.width + 20 || f.y < cy - 20 || f.y > cy + canvas.height + 20) return;
      ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x - cx, f.y - cy, 3.5, 0, 6.29); ctx.fill();
    });
    function inView(x, y) { return x > cx - 80 && x < cx + canvas.width + 80 && y > cy - 100 && y < cy + canvas.height + 80; }
    // Walls, fires (under entities).
    game.walls.forEach(function (wl) {
      if (!inView(wl.x, wl.y)) return;
      ctx.fillStyle = "#8a5a2b"; ctx.fillRect(wl.x - cx - 26, wl.y - cy - 22, 52, 40);
      ctx.fillStyle = "#a9743c"; ctx.fillRect(wl.x - cx - 26, wl.y - cy - 22, 52, 8);
      ctx.fillRect(wl.x - cx - 26, wl.y - cy - 2, 52, 6);
    });
    game.fires.forEach(function (f) {
      if (!inView(f.x, f.y)) return;
      var fl = Math.sin(f.flicker) * 4;
      ctx.fillStyle = "#5a5a5a";
      ctx.beginPath(); ctx.arc(f.x - cx, f.y - cy + 6, 22, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(f.x - cx - 16, f.y - cy - 2, 32, 8);
      ctx.fillStyle = "#ff7b00";
      ctx.beginPath(); ctx.moveTo(f.x - cx, f.y - cy - 34 - fl); ctx.lineTo(f.x - cx - 11, f.y - cy + 2); ctx.lineTo(f.x - cx + 11, f.y - cy + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd34d";
      ctx.beginPath(); ctx.moveTo(f.x - cx, f.y - cy - 20 - fl); ctx.lineTo(f.x - cx - 6, f.y - cy + 2); ctx.lineTo(f.x - cx + 6, f.y - cy + 2); ctx.closePath(); ctx.fill();
    });
    // Rocks, bushes, trees.
    w.rocks.forEach(function (r) {
      if (!inView(r.x, r.y)) return;
      ctx.fillStyle = "#7d8a94"; ctx.beginPath(); ctx.arc(r.x - cx, r.y - cy, r.r, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#aab6c0"; ctx.beginPath(); ctx.arc(r.x - cx - 5, r.y - cy - 6, r.r * 0.5, 0, 6.29); ctx.fill();
    });
    w.bushes.forEach(function (b) {
      if (!inView(b.x, b.y)) return;
      ctx.fillStyle = "#2e7d32"; ctx.beginPath(); ctx.arc(b.x - cx, b.y - cy, 18, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#4caf50"; ctx.beginPath(); ctx.arc(b.x - cx - 8, b.y - cy - 5, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#7b1fa2";
      for (var i = 0; i < b.berries; i++) { ctx.beginPath(); ctx.arc(b.x - cx - 10 + i * 10, b.y - cy + 4, 3.5, 0, 6.29); ctx.fill(); }
    });
    w.trees.forEach(function (tr) { if (inView(tr.x, tr.y)) drawTree(tr.x - cx, tr.y - cy, tr.kind, tr.sway, t); });
    // Wolves.
    game.wolves.forEach(function (wolf) {
      if (wolf.dead || !inView(wolf.x, wolf.y)) return;
      var wx = wolf.x - cx, wy = wolf.y - cy;
      var bob = Math.sin(wolf.phase) * 2;
      ctx.fillStyle = wolf.hurtFlash > 0 ? "#ff8a7a" : "#5d6b7a";
      ctx.beginPath(); ctx.ellipse(wx, wy + bob, 22, 12, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(wx + 20, wy - 8 + bob, 10, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wx + 14, wy - 16 + bob); ctx.lineTo(wx + 18, wy - 26 + bob); ctx.lineTo(wx + 22, wy - 16 + bob); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wx - 20, wy - 4 + bob); ctx.lineTo(wx - 32, wy - 14 + bob); ctx.lineTo(wx - 28, wy + 2 + bob); ctx.fill();
      ctx.fillStyle = "#ff2222"; ctx.beginPath(); ctx.arc(wx + 23, wy - 10 + bob, 2.5, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#c81e1e"; ctx.fillRect(wx - 14, wy - 26, 28 * (wolf.hp / wolf.maxHp), 4);
    });
    // Player: hooded castaway.
    var px = p.x - cx, py = p.y - cy;
    var legSwing = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(px - 9, py + 8 + legSwing, 7, 12); ctx.fillRect(px + 2, py + 8 - legSwing, 7, 12);
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(px - 13, py - 8, 26, 20);
    ctx.fillStyle = "#e8b98a";
    ctx.beginPath(); ctx.arc(px, py - 16, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#7b2d12";
    ctx.beginPath(); ctx.arc(px, py - 19, 10, 3.4, 6.0); ctx.fill();
    ctx.fillStyle = "#2c1c10"; ctx.fillRect(px - 4, py - 20, 8, 3);
    if (p.hurtCd > 0.4) { ctx.fillStyle = "rgba(255,0,0,.35)"; ctx.beginPath(); ctx.arc(px, py - 6, 24, 0, 6.29); ctx.fill(); }
    if (game.inventory.torch > 0) {
      ctx.fillStyle = "#ff9d00"; ctx.beginPath(); ctx.arc(px + p.facing * 20, py - 4, 5, 0, 6.29); ctx.fill();
    }
    // Gather progress ring.
    if (game.gather) {
      var g = game.gather;
      ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(g.node.x - cx, g.node.y - cy - 46, 14, -1.57, -1.57 + 6.28 * (g.t / g.need)); ctx.stroke();
    }
    // Particles + floating texts.
    game.particles.forEach(function (pt) {
      ctx.globalAlpha = Math.max(0, pt.life * 2); ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - cx, pt.y - cy, 4, 4);
    });
    ctx.globalAlpha = 1;
    ctx.font = "bold 15px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
    game.floats.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x - cx, f.y - cy);
    });
    ctx.globalAlpha = 1;
    // Sun / moon + day-night tint.
    var tt = game.time;
    var sunAngle = (tt - 0.05) / 0.57 * Math.PI; // day arc
    if (!game.isNight && sunAngle > 0 && sunAngle < Math.PI) {
      var sx = 120 + Math.cos(Math.PI - sunAngle) * 0 + (sunAngle / Math.PI) * 1040;
      var sy = 120 - Math.sin(sunAngle) * 70;
      ctx.fillStyle = "#ffdf4d"; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(255,223,77,.35)"; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 6.29); ctx.fill();
    }
    if (game.isNight) {
      ctx.fillStyle = "rgba(5,10,30,.55)"; ctx.fillRect(-20, -20, canvas.width + 40, canvas.height + 40);
      ctx.fillStyle = "#e8ecff"; ctx.beginPath(); ctx.arc(1080, 90, 24, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(5,10,30,.55)"; ctx.beginPath(); ctx.arc(1092, 82, 20, 0, 6.29); ctx.fill();
      // Firelight + torch light cut through the dark.
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      function glow(x, y, r, a) {
        var gr = ctx.createRadialGradient(x, y, 8, x, y, r);
        gr.addColorStop(0, "rgba(255,180,60," + a + ")"); gr.addColorStop(1, "rgba(255,180,60,0)");
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
      }
      game.fires.forEach(function (f) { glow(f.x - cx, f.y - cy, 190, 0.85); });
      glow(px, py, game.inventory.torch > 0 ? 170 : 110, 0.5);
      ctx.restore();
    }
    ctx.restore();
    // Low-health red vignette.
    var flashEl = document.getElementById("flash");
    flashEl.style.opacity = game.flash > 0 ? game.flash : (p.health < 30 && game.state === "playing" ? 0.35 : 0);
  }

  // ---- deterministic screenshot staging ---------------------------------------
  function applyShot() {
    newRun();
    var p = game.player, w = game.world;
    // Put the player near a tree on dry land, away from the pond.
    var tree = null;
    for (var ti = 0; ti < w.trees.length; ti++) {
      var cand = w.trees[ti];
      if (Math.hypot(cand.x - w.pond.x, cand.y - w.pond.y) > 240 && !w.isWater(cand.x, cand.y)) { tree = cand; break; }
    }
    if (!tree) tree = w.trees[0];
    p.x = tree.x + 70; p.y = tree.y + 60;
    Items.add(game.inventory, "wood", 8); Items.add(game.inventory, "stone", 5);
    Items.add(game.inventory, "fiber", 4); Items.add(game.inventory, "berry", 6);
    if (shotMode === "day") {
      game.time = 0.30; game.isNight = false;
    } else if (shotMode === "night") {
      game.time = 0.80; game.isNight = true;
      game.fires.push({ x: p.x + 60, y: p.y + 40, lit: true, flicker: 0 });
      Items.add(game.inventory, "meat", 2);
      game.wolves.push(Enemies.spawnWolf(w, p, rand));
      game.wolves[0].x = p.x + 220; game.wolves[0].y = p.y - 60;
    } else if (shotMode === "craft") {
      game.time = 0.35; game.isNight = false;
      game.fires.push({ x: p.x + 70, y: p.y + 50, lit: true, flicker: 0 });
      game.walls.push({ x: p.x - 80, y: p.y + 50, hp: 40 });
      // Push them out from behind the centred build menu so both are visible.
      game.fires[game.fires.length - 1].x = p.x + 330; game.fires[game.fires.length - 1].y = p.y + 120;
      game.walls[game.walls.length - 1].x = p.x - 330; game.walls[game.walls.length - 1].y = p.y + 120;
      Items.add(game.inventory, "cooked", 3); Items.add(game.inventory, "torch", 1); Items.add(game.inventory, "club", 1);
      UI.show("build-menu", true); UI.renderBuildMenu(game);
      UI.showMessage("Campfire + wall built — craft more with B!");
    } else if (shotMode === "threat") {
      game.time = 0.85; game.isNight = true;
      p.health = 25; p.hunger = 30; game.flash = 0.9; game.shake = 6;
      for (var i = 0; i < 3; i++) {
        var wolf = Enemies.spawnWolf(w, p, rand);
        wolf.x = p.x + 90 + i * 55; wolf.y = p.y - 70 + i * 45;
        game.wolves.push(wolf);
      }
      UI.showMessage("🐺 Wolves attack! Fight or run to the fire!");
    }
    game.camX = Math.max(0, Math.min(w.W - canvas.width, p.x - canvas.width / 2));
    game.camY = Math.max(0, Math.min(w.H - canvas.height, p.y - canvas.height / 2));
    UI.renderHUD(game);
  }

  // ---- boot --------------------------------------------------------------------
  window.GAME = game;
  window.__GAME_ERRORS__ = [];
  window.addEventListener("error", function (e) { window.__GAME_ERRORS__.push(String(e.message)); });
  document.getElementById("start-btn").addEventListener("click", function () { AudioFX.unlock(); newRun(); });
  document.getElementById("resume-btn").addEventListener("click", togglePause);
  document.getElementById("restart-btn").addEventListener("click", function () { newRun(); });
  document.getElementById("restart-btn2").addEventListener("click", function () { newRun(); });
  document.getElementById("help-close").addEventListener("click", function () { UI.show("help-panel", false); });

  if (shotMode) {
    applyShot();
  } else {
    game.world = World.makeWorld(seed);
    game.player = Player.makePlayer(game.world.cx, game.world.cy + 180);
    game.camX = Math.max(0, Math.min(game.world.W - canvas.width, game.player.x - canvas.width / 2));
    game.camY = Math.max(0, Math.min(game.world.H - canvas.height, game.player.y - canvas.height / 2));
  }
  var marker = document.getElementById("test-marker");
  marker.setAttribute("data-ready", "true");
  marker.textContent = "ASHEN-ISLE-READY seed=" + seed + " shot=" + shotMode;

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    if (game.world && game.player) render(now / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
