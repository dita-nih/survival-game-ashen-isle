// world.js — seeded procedural island: terrain, trees, rocks, bushes, pond.
(function () {
  "use strict";
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeWorld(seed) {
    var rand = mulberry32(seed);
    var W = 2200, H = 1600;
    var cx = W / 2, cy = H / 2;
    var trees = [], rocks = [], bushes = [], flowers = [];
    function onLand(x, y) {
      var dx = (x - cx) / (W / 2), dy = (y - cy) / (H / 2);
      return dx * dx + dy * dy < 0.86;
    }
    function farFromOthers(list, x, y, d) {
      for (var i = 0; i < list.length; i++) {
        var dx = list[i].x - x, dy = list[i].y - y;
        if (dx * dx + dy * dy < d * d) return false;
      }
      return true;
    }
    var i, x, y;
    for (i = 0; i < 90; i++) {
      x = 120 + rand() * (W - 240); y = 120 + rand() * (H - 240);
      if (onLand(x, y) && farFromOthers(trees, x, y, 95) && farFromOthers(rocks, x, y, 70))
        trees.push({ x: x, y: y, hp: 3, maxHp: 3, sway: rand() * 6.28, kind: rand() < 0.25 ? "pine" : "oak" });
    }
    for (i = 0; i < 55; i++) {
      x = 120 + rand() * (W - 240); y = 120 + rand() * (H - 240);
      if (onLand(x, y) && farFromOthers(rocks, x, y, 80) && farFromOthers(trees, x, y, 80))
        rocks.push({ x: x, y: y, hp: 3, maxHp: 3, r: 16 + rand() * 14 });
    }
    for (i = 0; i < 46; i++) {
      x = 120 + rand() * (W - 240); y = 120 + rand() * (H - 240);
      if (onLand(x, y) && farFromOthers(bushes, x, y, 90))
        bushes.push({ x: x, y: y, hp: 2, maxHp: 2, berries: 3 });
    }
    for (i = 0; i < 130; i++) {
      x = 80 + rand() * (W - 160); y = 80 + rand() * (H - 160);
      if (onLand(x, y)) flowers.push({ x: x, y: y, c: ["#ff6b9d", "#ffd34d", "#c9a0ff", "#ffffff"][i % 4] });
    }
    // Pond in the north-west quadrant.
    var pond = { x: cx - 420, y: cy - 320, rx: 150, ry: 100 };
    return { W: W, H: H, cx: cx, cy: cy, trees: trees, rocks: rocks, bushes: bushes,
      flowers: flowers, pond: pond, rand: rand,
      isWater: function (px, py) {
        var dx = (px - pond.x) / pond.rx, dy = (py - pond.y) / pond.ry;
        if (dx * dx + dy * dy < 1) return true;
        var ox = (px - cx) / (W / 2), oy = (py - cy) / (H / 2);
        return ox * ox + oy * oy >= 0.86;
      },
      isBeach: function (px, py) {
        var ox = (px - cx) / (W / 2), oy = (py - cy) / (H / 2);
        var d = ox * ox + oy * oy;
        return d >= 0.72 && d < 0.86;
      } };
  }
  window.World = { makeWorld: makeWorld, mulberry32: mulberry32 };
})();
