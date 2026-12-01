// player.js — movement, health/hunger, eating, attacking.
(function () {
  "use strict";
  function makePlayer(x, y) {
    return { x: x, y: y, r: 16, speed: 210, vx: 0, vy: 0,
      health: 100, maxHealth: 100, hunger: 100, maxHunger: 100,
      facing: 1, walkPhase: 0, moving: false, attackCd: 0, hurtCd: 0,
      selected: 0, dead: false };
  }
  function update(p, keys, dt, world) {
    if (p.dead) return;
    var dx = 0, dy = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
    var len = Math.hypot(dx, dy);
    p.moving = len > 0;
    if (len > 0) {
      dx /= len; dy /= len;
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
      p.walkPhase += dt * 11;
      p.x += dx * p.speed * dt;
      p.y += dy * p.speed * dt;
    }
    // Stay on the island, out of deep water.
    p.x = Math.max(60, Math.min(world.W - 60, p.x));
    p.y = Math.max(60, Math.min(world.H - 60, p.y));
    if (world.isWater(p.x, p.y)) { p.x -= dx * p.speed * dt * 1.4; p.y -= dy * p.speed * dt * 1.4; }
    // Solid trees and rocks push the player out.
    var i, e, ddx, ddy, d, push;
    var solids = world.trees.concat(world.rocks);
    for (i = 0; i < solids.length; i++) {
      e = solids[i]; ddx = p.x - e.x; ddy = p.y - e.y; d = Math.hypot(ddx, ddy);
      var minD = p.r + (e.r || 14);
      if (d > 0.01 && d < minD) { push = (minD - d) / d; p.x += ddx * push; p.y += ddy * push; }
    }
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.hurtCd > 0) p.hurtCd -= dt;
    // Hunger drains; starvation drains health.
    p.hunger = Math.max(0, p.hunger - dt * 0.55);
    if (p.hunger <= 0) p.health = Math.max(0, p.health - dt * 2.2);
    if (p.health <= 0) { p.health = 0; p.dead = true; }
  }
  function eat(p, inv) {
    var key = Items.ORDER[p.selected];
    if (key === "berry" && inv.berry > 0) {
      inv.berry--; p.hunger = Math.min(p.maxHunger, p.hunger + 15);
      AudioFX.eat(); return "Ate a berry. +15 hunger.";
    }
    if (key === "cooked" && inv.cooked > 0) {
      inv.cooked--; p.hunger = Math.min(p.maxHunger, p.hunger + 35);
      p.health = Math.min(p.maxHealth, p.health + 5);
      AudioFX.eat(); return "Ate cooked meat. +35 hunger, +5 health.";
    }
    if (key === "meat") return "Raw meat is unsafe — cook it at a campfire (E near fire).";
    return "Nothing edible selected. Select berries or cooked meat (keys 1–8).";
  }
  function attackDamage(inv) { return inv.club > 0 ? 50 : 25; }
  window.Player = { makePlayer: makePlayer, update: update, eat: eat, attackDamage: attackDamage };
})();
