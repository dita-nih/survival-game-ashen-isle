// enemies.js — wolves: spawn at night, chase, bite, fear fire, drop meat.
(function () {
  "use strict";
  function spawnWolf(world, player, rand) {
    var angle = rand() * Math.PI * 2, dist = 420 + rand() * 220;
    var x = player.x + Math.cos(angle) * dist, y = player.y + Math.sin(angle) * dist;
    x = Math.max(80, Math.min(world.W - 80, x));
    y = Math.max(80, Math.min(world.H - 80, y));
    return { x: x, y: y, r: 15, hp: 60, maxHp: 60, speed: 150 + rand() * 30,
      biteCd: 0, hurtFlash: 0, howlCd: 2 + rand() * 4, phase: rand() * 6.28, dead: false };
  }
  function nearestFire(x, y, fires) {
    var best = 1e9;
    for (var i = 0; i < fires.length; i++) {
      var d = Math.hypot(fires[i].x - x, fires[i].y - y);
      if (d < best) best = d;
    }
    return best;
  }
  function update(wolves, player, fires, world, dt, rand) {
    for (var i = 0; i < wolves.length; i++) {
      var w = wolves[i];
      if (w.dead) continue;
      w.phase += dt * 9;
      if (w.biteCd > 0) w.biteCd -= dt;
      if (w.hurtFlash > 0) w.hurtFlash -= dt;
      if (w.howlCd > 0) { w.howlCd -= dt; if (w.howlCd <= 0) { AudioFX.wolf(); w.howlCd = 6 + rand() * 6; } }
      var dx = player.x - w.x, dy = player.y - w.y;
      var dist = Math.hypot(dx, dy) || 1;
      var fireD = nearestFire(w.x, w.y, fires);
      var fleeing = fireD < 130 && dist > 90;
      var dirx = fleeing ? -dx / dist : dx / dist;
      var diry = fleeing ? -dy / dist : dy / dist;
      var speed = fleeing ? w.speed * 0.85 : w.speed;
      if (dist > 34) { w.x += dirx * speed * dt; w.y += diry * speed * dt; }
      if (world.isWater(w.x, w.y)) { w.x -= dirx * speed * dt * 2; w.y -= diry * speed * dt * 2; }
      // Bite when close.
      if (dist < 46 && w.biteCd <= 0 && !player.dead && player.hurtCd <= 0) {
        player.health = Math.max(0, player.health - 8);
        player.hurtCd = 0.9; w.biteCd = 1.1;
        AudioFX.hurt();
        if (player.health <= 0) player.dead = true;
        return { bitten: true };
      }
    }
    return null;
  }
  function attackWolves(wolves, x, y, dmg) {
    var hitAny = false;
    for (var i = 0; i < wolves.length; i++) {
      var w = wolves[i];
      if (w.dead) continue;
      if (Math.hypot(w.x - x, w.y - y) < 78) {
        w.hp -= dmg; w.hurtFlash = 0.25; hitAny = true;
        if (w.hp <= 0) { w.dead = true; AudioFX.wolfDie(); }
      }
    }
    return hitAny;
  }
  window.Enemies = { spawnWolf: spawnWolf, update: update, attackWolves: attackWolves };
})();
