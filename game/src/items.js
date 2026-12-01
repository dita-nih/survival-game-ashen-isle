// items.js — inventory, recipes, gathering yields.
(function () {
  "use strict";
  var DEFS = {
    wood:   { name: "Wood",   icon: "🪵", desc: "Chopped from trees" },
    stone:  { name: "Stone",  icon: "🪨", desc: "Mined from rocks" },
    fiber:  { name: "Fiber",  icon: "🌿", desc: "Gathered from bushes" },
    berry:  { name: "Berry",  icon: "🫐", desc: "Food · E to eat (+15 hunger)" },
    meat:   { name: "Raw Meat", icon: "🥩", desc: "From wolves · cook at a campfire" },
    cooked: { name: "Cooked Meat", icon: "🍖", desc: "Food · E to eat (+35 hunger, +5 HP)" },
    torch:  { name: "Torch",  icon: "🔥", desc: "Portable light · crafted" },
    club:   { name: "Club",   icon: "🏏", desc: "Weapon · 2× attack damage" }
  };
  var ORDER = ["wood", "stone", "fiber", "berry", "meat", "cooked", "torch", "club"];
  var RECIPES = [
    { id: "campfire", name: "🔥 Campfire", cost: { wood: 5, stone: 3 },
      desc: "Light + warmth. Wolves keep away. Cook meat with E nearby." },
    { id: "wall", name: "🪵 Wooden Wall", cost: { wood: 4 },
      desc: "A sturdy shelter wall. Blocks wolves." },
    { id: "torch", name: "🔥 Torch", cost: { wood: 2, fiber: 1 },
      desc: "Carry light with you at night." },
    { id: "club", name: "🏏 Wooden Club", cost: { wood: 3, fiber: 2 },
      desc: "A real weapon. Double attack damage." }
  ];
  function newInventory() {
    var inv = {};
    ORDER.forEach(function (k) { inv[k] = 0; });
    return inv;
  }
  function add(inv, key, n) { inv[key] = (inv[key] || 0) + n; }
  function canAfford(inv, cost) {
    for (var k in cost) if ((inv[k] || 0) < cost[k]) return false;
    return true;
  }
  function pay(inv, cost) { for (var k in cost) inv[k] -= cost[k]; }
  window.Items = { DEFS: DEFS, ORDER: ORDER, RECIPES: RECIPES,
    newInventory: newInventory, add: add, canAfford: canAfford, pay: pay };
})();
