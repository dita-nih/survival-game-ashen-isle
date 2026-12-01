// ui.js — HUD bars, inventory slots, build menu, messages, overlays.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var messageTimer = null;
  function showMessage(text, ms) {
    var el = $("message");
    el.textContent = text;
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(function () { el.textContent = ""; }, ms || 2600);
  }
  function renderHUD(game) {
    var p = game.player;
    $("health-fill").style.width = Math.max(0, p.health) + "%";
    $("hunger-fill").style.width = Math.max(0, p.hunger) + "%";
    $("health-num").textContent = Math.ceil(p.health);
    $("hunger-num").textContent = Math.ceil(p.hunger);
    $("day-label").textContent = "Day " + game.day;
    var night = game.isNight;
    $("time-label").textContent = night ? "🌙 Night — wolves hunt" : "☀ Day " + game.clockText;
    $("score-label").textContent = "Score " + game.score + " · 🐺 " + game.wolvesAlive;
    var inv = $("inventory");
    if (inv.children.length !== Items.ORDER.length) {
      inv.innerHTML = "";
      Items.ORDER.forEach(function (key, idx) {
        var d = document.createElement("div");
        d.className = "slot"; d.dataset.key = key;
        d.innerHTML = '<div class="key">' + (idx + 1) + '</div><div class="icon">' + Items.DEFS[key].icon +
          '</div><div class="name">' + Items.DEFS[key].name + '</div><div class="count">0</div>';
        d.addEventListener("click", function () { game.selectSlot(idx); });
        inv.appendChild(d);
      });
    }
    Array.prototype.forEach.call(inv.children, function (slot, idx) {
      var key = Items.ORDER[idx];
      slot.querySelector(".count").textContent = game.inventory[key] || 0;
      slot.classList.toggle("selected", idx === game.player.selected);
    });
  }
  function renderBuildMenu(game) {
    var list = $("build-list");
    list.innerHTML = "";
    Items.RECIPES.forEach(function (r) {
      var afford = Items.canAfford(game.inventory, r.cost);
      var costText = Object.keys(r.cost).map(function (k) {
        return Items.DEFS[k].icon + " " + r.cost[k] + " " + Items.DEFS[k].name;
      }).join(" · ");
      var div = document.createElement("div");
      div.className = "recipe" + (afford ? "" : " cant");
      div.innerHTML = '<div><div class="r-name">' + r.name + '</div><div class="r-desc">' +
        r.desc + '</div></div><div class="r-cost">' + costText + '</div>';
      div.addEventListener("click", function () { game.tryBuild(r.id); });
      list.appendChild(div);
    });
  }
  function show(id, on) { $(id).classList.toggle("hidden", !on); }
  window.UI = { showMessage: showMessage, renderHUD: renderHUD,
    renderBuildMenu: renderBuildMenu, show: show, $: $ };
})();
