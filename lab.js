// Seasonal touches for Aarnav's Lab. Christmas mode runs from 1 December to 6 January.
(function () {
  var d = new Date(), m = d.getMonth(), day = d.getDate();
  var xmas = (m === 11) || (m === 0 && day <= 6) || /[?&]xmas=1/.test(location.search);
  if (!xmas) return;
  document.documentElement.classList.add("xmas");

  // A string of old-style bulbs hanging from a sagging wire under the header. Drawn to the real width
  // (no stretching), redrawn on resize, with small random tilts so it looks hand-hung.
  function lights() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var wrap = nav.querySelector(".xmas-lights");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "xmas-lights";
      wrap.setAttribute("aria-hidden", "true");
      nav.appendChild(wrap);
    }
    var W = nav.clientWidth, span = W < 600 ? 74 : 104, n = Math.max(3, Math.round(W / span)), step = W / n;
    var cols = ["#ff4d5a", "#ffc93c", "#38c172", "#3b9cff", "#ff8a3d", "#c86bff"];
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var d = "M0 2", bulbs = "", hooks = "", k = 0;
    for (var i = 0; i < n; i++) {
      var x0 = i * step, x1 = x0 + step, sag = 12 + rnd() * 7, cx = x0 + step / 2, cy = 2 + sag * 2;
      d += " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + x1.toFixed(1) + " 2";
      hooks += '<circle class="hook" cx="' + x1.toFixed(1) + '" cy="2" r="2.2"/>';
      [0.3, 0.7].forEach(function (t) {
        var x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1;
        var y = (1 - t) * (1 - t) * 2 + 2 * t * (1 - t) * cy + t * t * 2;
        var slope = 2 * (1 - t) * (cy - 2) + 2 * t * (2 - cy);
        var r = Math.atan2(slope, step) * 57.3 * 0.5 + (rnd() * 14 - 7);
        var c = cols[k % cols.length];
        bulbs += '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')"><g class="bulb" style="--r:' + r.toFixed(1) + 'deg;animation-delay:-' + (rnd() * 4).toFixed(2) + 's">' +
          '<rect class="cap" x="-3" y="-1" width="6" height="6" rx="1.2"/>' +
          '<path class="glass" style="color:' + c + ";animation-delay:-" + (rnd() * 2.6).toFixed(2) + 's" fill="' + c + '" d="M-3.6 5 C-7.5 9 -6.5 18 0 21.5 C6.5 18 7.5 9 3.6 5 Z"/>' +
          '<ellipse class="shine" cx="-1.8" cy="11" rx="1.1" ry="3"/></g></g>';
        k++;
      });
    }
    wrap.innerHTML = '<svg width="' + W + '" height="40" viewBox="0 0 ' + W + ' 40"><path class="wire" d="' + d + '"/>' + hooks + bulbs + "</svg>";
  }
  var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(lights, 150); });

  // gentle snow over the page (not on pages with their own snow)
  function snow() {
    if (document.body.hasAttribute("data-no-snow") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var c = document.createElement("canvas"), ctx = c.getContext("2d"), w, h, flakes = [];
    c.className = "lab-snow"; c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    function size() { w = c.width = innerWidth * devicePixelRatio; h = c.height = innerHeight * devicePixelRatio; }
    size(); addEventListener("resize", size);
    for (var i = 0; i < 55; i++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, s: 0.15 + Math.random() * 0.35, d: Math.random() * 6 });
    var dark = function () { return document.documentElement.dataset.theme === "dark"; };
    (function tick(t) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dark() ? "rgba(255,255,255,.75)" : "rgba(120,150,190,.45)";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.s / 500; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        ctx.beginPath(); ctx.arc((f.x + Math.sin(t / 1800 + f.d) * 0.012) * w, f.y * h, f.r * devicePixelRatio, 0, 7); ctx.fill();
      }
      requestAnimationFrame(tick);
    })(0);
  }
  function start() { lights(); snow(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
