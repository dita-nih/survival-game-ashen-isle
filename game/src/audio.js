// audio.js — tiny WebAudio synth. No audio files, no network.
(function () {
  "use strict";
  var ctx = null, muted = false, unlocked = false;
  function ensure() {
    // Never create an AudioContext before a user gesture: Chrome logs a
    // console warning for autoplay AudioContext creation.
    if (!unlocked) return null;
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensure(); if (!c) return;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.12, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    } catch (e) { /* audio is best-effort */ }
  }
  window.AudioFX = {
    chop: function () { tone(180, 0.12, "square", 0.10, 90); },
    mine: function () { tone(520, 0.08, "square", 0.08, 240); tone(90, 0.1, "triangle", 0.12, 60); },
    pickup: function () { tone(660, 0.09, "sine", 0.12, 990); },
    eat: function () { tone(300, 0.1, "sine", 0.12, 420); tone(420, 0.1, "sine", 0.1, 560); },
    build: function () { tone(220, 0.12, "triangle", 0.12, 330); tone(440, 0.14, "triangle", 0.1, 660); },
    hurt: function () { tone(140, 0.25, "sawtooth", 0.16, 60); },
    hit: function () { tone(200, 0.1, "square", 0.12, 110); },
    wolf: function () { tone(320, 0.5, "sawtooth", 0.07, 180); },
    wolfDie: function () { tone(400, 0.3, "sawtooth", 0.1, 80); },
    night: function () { tone(196, 0.6, "sine", 0.08, 98); tone(147, 0.8, "sine", 0.06, 73); },
    dawn: function () { tone(262, 0.4, "sine", 0.08, 523); tone(392, 0.5, "sine", 0.06, 587); },
    cook: function () { tone(500, 0.15, "sine", 0.1, 750); },
    gameover: function () { tone(220, 0.5, "triangle", 0.14, 110); tone(165, 0.9, "triangle", 0.12, 55); },
    toggleMute: function () { muted = !muted; return muted; },
    unlock: function () { unlocked = true; ensure(); }
  };
})();
