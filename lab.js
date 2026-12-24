// Seasonal touches for Aarnav's Lab. Christmas mode runs from 1 December to 6 January.
// Add ?xmas=1 to any lab address to preview it at other times.
(function () {
  var now = new Date(), m = now.getMonth(), day = now.getDate();
  var xmas = (m === 11) || (m === 0 && day <= 6) || /[?&]xmas=1/.test(location.search);
  if (!xmas) return;
  var root = document.documentElement;
  root.classList.add("xmas");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COLS = ["#ff4d5a", "#ffc93c", "#38c172", "#3b9cff", "#ff8a3d", "#c86bff"];
  var NS = "http://www.w3.org/2000/svg";

  /* ---------------- sound: a tiny bell, made in the browser ---------------- */
  var audio = null;
  var NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]; // C major pentatonic-ish, two octaves
  function bell(i) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var t = audio.currentTime, f = NOTES[i % NOTES.length];
      [1, 2.76].forEach(function (mult, k) {
        var o = audio.createOscillator(), g = audio.createGain();
        o.type = "sine"; o.frequency.value = f * mult;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(k ? 0.025 : 0.09, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (k ? 0.4 : 1.1));
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.2);
      });
    } catch (e) { /* no sound, no problem */ }
  }

  /* ---------------- string lights: tap a bulb to ring it ---------------- */
  // Drawn at the header's real pixel width (never stretched), with each dip's depth in proportion
  // to its width, and redrawn whenever the header changes size.
  var lastW = 0;
  function lights() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var W = Math.round(nav.getBoundingClientRect().width);
    if (!W || W === lastW) return;
    lastW = W;
    var wrap = nav.querySelector(".xmas-lights");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "xmas-lights";
      nav.appendChild(wrap);
    }
    var phone = W < 600, span = phone ? 82 : 110, n = Math.max(3, Math.round(W / span)), step = W / n;
    var s = phone ? 0.85 : 1, H = 44;
    var seed = 11, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var d = "M0 3", out = "", k = 0;
    for (var i = 0; i < n; i++) {
      var x0 = i * step, x1 = x0 + step, sag = step * (0.11 + rnd() * 0.04), cx = x0 + step / 2, cy = 3 + sag * 2;
      d += " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + x1.toFixed(1) + " 3";
      if (i < n - 1) out += '<circle class="hook" cx="' + x1.toFixed(1) + '" cy="3" r="2.4"/>';
      [0.32, 0.68].forEach(function (t) {
        var x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1;
        var y = (1 - t) * (1 - t) * 3 + 2 * t * (1 - t) * cy + t * t * 3;
        var slope = 2 * (1 - t) * (cy - 3) + 2 * t * (3 - cy);
        var r = Math.atan2(slope, step) * 28 + (rnd() * 10 - 5);
        var c = COLS[k % COLS.length];
        out += '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + s + ')">' +
          '<g class="bulb" data-i="' + k + '" data-c="' + (k % COLS.length) + '" style="--r:' + r.toFixed(1) + "deg;animation-delay:-" + (rnd() * 4).toFixed(2) + 's">' +
          '<circle class="hit" cx="0" cy="11" r="15"/>' +
          '<rect class="cap" x="-3.2" y="-1" width="6.4" height="6.5" rx="1.3"/>' +
          '<path class="glass" style="color:' + c + ";fill:" + c + ";animation-delay:-" + (rnd() * 2.6).toFixed(2) + 's" d="M-3.8 5.2 C-7.6 9 -6.8 18.2 0 21.8 C6.8 18.2 7.6 9 3.8 5.2 Z"/>' +
          '<ellipse class="shine" cx="-1.9" cy="11" rx="1.1" ry="3"/></g></g>';
        k++;
      });
    }
    wrap.innerHTML = '<svg xmlns="' + NS + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMinYMin meet" role="group" aria-label="Christmas lights: tap a bulb to ring it">' +
      '<path class="wire" d="' + d + '"/>' + out + "</svg>";
  }
  function ringBulb(b) {
    var ci = (+b.dataset.c + 1) % COLS.length, glass = b.querySelector(".glass");
    b.dataset.c = ci;
    glass.style.color = COLS[ci]; glass.style.fill = COLS[ci];
    b.classList.remove("ring"); void b.getBoundingClientRect(); b.classList.add("ring");
    bell(+b.dataset.i);
    var r = b.getBoundingClientRect();
    puff(r.left + r.width / 2, r.bottom, 8, COLS[ci]);
  }
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".xmas-lights .bulb");
    if (b) { e.preventDefault(); ringBulb(b); }
  });

  /* ---------------- snow, plus a puff of it wherever you tap ---------------- */
  var bursts = [], canvas = null, ctx = null, cw = 0, ch = 0, dpr = 1;
  function puff(x, y, count, color) {
    if (calm || !canvas) return;
    for (var i = 0; i < (count || 18); i++) {
      var a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
      bursts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 1.5 + Math.random() * 2.5, life: 1, c: color });
    }
  }
  function snow() {
    if (calm) return;
    var own = document.body.hasAttribute("data-no-snow");
    canvas = document.createElement("canvas"); ctx = canvas.getContext("2d");
    canvas.className = "lab-snow"; canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    function size() { dpr = devicePixelRatio || 1; cw = canvas.width = innerWidth * dpr; ch = canvas.height = innerHeight * dpr; }
    size(); addEventListener("resize", size);
    var flakes = [];
    if (!own) for (var i = 0; i < (innerWidth < 600 ? 35 : 55); i++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, s: 0.15 + Math.random() * 0.35, d: Math.random() * 6 });
    var dark = function () { return root.dataset.theme === "dark"; };
    (function tick(t) {
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = dark() ? "rgba(255,255,255,.75)" : "rgba(120,150,190,.45)";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s / 500; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        ctx.beginPath(); ctx.arc((f.x + Math.sin(t / 1800 + f.d) * 0.012) * cw, f.y * ch, f.r * dpr, 0, 7); ctx.fill();
      }
      for (var j = bursts.length - 1; j >= 0; j--) {
        var p = bursts[j];
        p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.vx *= 0.98; p.life -= 0.018;
        if (p.life <= 0) { bursts.splice(j, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.c || (dark() ? "#fff" : "#9fb6d6");
        ctx.beginPath(); ctx.arc(p.x * dpr, p.y * dpr, p.r * dpr, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(tick);
    })(0);
    // tap on empty page space (not links, buttons or form fields) for a puff of snow
    document.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a, button, input, textarea, select, label, .xmas-lights, .scene, .modal, .falling-gift")) return;
      puff(e.clientX, e.clientY, 16);
    });
  }

  /* ---------------- countdown in the banner ---------------- */
  function countdown() {
    var el = document.querySelector("[data-xmas-count]");
    if (!el) return;
    var t = new Date(), y = t.getMonth() === 0 ? t.getFullYear() - 1 : t.getFullYear();
    var xmasDay = new Date(y, 11, 25), next = new Date(y, 11, 26);
    function paint() {
      var n = new Date(), ms = xmasDay - n;
      if (n >= xmasDay && n < next) el.textContent = "🎅 It's Christmas! Merry Christmas!";
      else if (n >= next) el.textContent = "✨ Happy holidays and a happy new year!";
      else {
        var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
        el.textContent = "⏳ " + (d ? d + "d " : "") + h + "h " + mi + "m " + (s < 10 ? "0" : "") + s + "s to Christmas";
      }
    }
    paint(); setInterval(paint, 1000);
  }

  /* ---------------- catch the falling gifts (lab home only) ---------------- */
  var CAUGHT = "lab-gifts-caught";
  function giftGame() {
    if (!document.body.hasAttribute("data-gift-game") || calm) return;
    var counter = document.createElement("button");
    counter.className = "gift-counter"; counter.type = "button";
    counter.setAttribute("aria-live", "polite");
    var caught = +localStorage.getItem(CAUGHT) || 0;
    function show() { counter.hidden = !caught; counter.textContent = "🎁 " + caught + " caught"; }
    show(); document.body.appendChild(counter);
    counter.onclick = function () { note(caught >= 5 ? "You're on Santa's nice list. ⭐" : "Catch the presents that float down the page!"); };
    function drop() {
      if (document.hidden) return later();
      var g = document.createElement("button");
      g.type = "button"; g.className = "falling-gift"; g.setAttribute("aria-label", "Catch the gift");
      var p = COLS[Math.floor(Math.random() * COLS.length)], rb = p === "#ffc93c" ? "#e0464a" : "#ffd75e";
      g.innerHTML = '<svg viewBox="0 0 40 46" width="40" height="46"><path d="M20 10 C12 0 4 6 11 10 M20 10 C28 0 36 6 29 10" fill="none" stroke="#16181d" stroke-width="5" stroke-linecap="round"/><path d="M20 10 C12 0 4 6 11 10 M20 10 C28 0 36 6 29 10" fill="none" stroke="' + rb + '" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="3" y="10" width="34" height="10" rx="2" fill="' + p + '" stroke="#16181d" stroke-width="2.4"/><rect x="6" y="20" width="28" height="23" rx="2" fill="' + p + '" stroke="#16181d" stroke-width="2.4"/>' +
        '<rect x="17" y="10" width="6" height="33" fill="' + rb + '" stroke="#16181d" stroke-width="1.4"/></svg>';
      g.style.left = (6 + Math.random() * 82) + "vw";
      g.style.setProperty("--sway", (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 30) + "px");
      g.style.animationDuration = (9 + Math.random() * 5) + "s";
      document.body.appendChild(g);
      var done = false;
      g.addEventListener("pointerdown", function (e) {
        if (done) return; done = true; e.preventDefault();
        var r = g.getBoundingClientRect();
        caught++; localStorage.setItem(CAUGHT, caught); show();
        counter.classList.remove("bump"); void counter.offsetWidth; counter.classList.add("bump");
        puff(r.left + r.width / 2, r.top + r.height / 2, 26, p);
        bell(caught + 2);
        g.classList.add("caught");
        setTimeout(function () { g.remove(); }, 400);
        if (caught === 1) note("Nice catch! 🎁 More presents float down now and then.");
        if (caught === 5) note("5 caught! You're on Santa's nice list. ⭐");
        if (caught === 25) note("25! Santa wants to hire you as an elf. 🧝");
      });
      g.addEventListener("animationend", function () { g.remove(); });
      later();
    }
    function later() { setTimeout(drop, 9000 + Math.random() * 12000); }
    setTimeout(drop, 3500);
  }
  function note(text) {
    var t = document.createElement("div");
    t.className = "xmas-note"; t.setAttribute("role", "status"); t.textContent = text;
    document.querySelectorAll(".xmas-note").forEach(function (x) { x.remove(); });
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3800);
  }

  function start() {
    lights();
    var nav = document.querySelector(".nav");
    if (nav && window.ResizeObserver) new ResizeObserver(lights).observe(nav);
    else addEventListener("resize", lights);
    if (document.fonts) document.fonts.ready.then(lights);
    snow(); countdown(); giftGame();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
