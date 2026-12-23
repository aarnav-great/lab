// Seasonal touches for Aarnav's Lab. Christmas mode runs from 1 December to 6 January.
(function () {
  var d = new Date(), m = d.getMonth(), day = d.getDate();
  var xmas = (m === 11) || (m === 0 && day <= 6) || /[?&]xmas=1/.test(location.search);
  if (!xmas) return;
  document.documentElement.classList.add("xmas");

  // string of lights under the header
  function lights() {
    var nav = document.querySelector(".nav");
    if (!nav || nav.querySelector(".xmas-lights")) return;
    var cols = ["#ff5a5f", "#ffd75e", "#4cd38a", "#4fa3ff", "#c77dff"], n = 40, s = "";
    for (var i = 0; i < n; i++) {
      var x = (i + 0.5) * (1000 / n), c = cols[i % cols.length];
      s += '<circle cx="' + x + '" cy="' + (i % 2 ? 15 : 12) + '" r="5" fill="' + c + '" stroke="#16181d" stroke-width="1.5" style="color:' + c + ';animation-delay:' + (Math.random() * 2).toFixed(2) + 's"/>';
    }
    var wrap = document.createElement("div");
    wrap.className = "xmas-lights";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<svg viewBox="0 0 1000 26" preserveAspectRatio="none"><path d="M0 4 Q12.5 12 25 4 T50 4 T75 4 T100 4 T125 4 T150 4 T175 4 T200 4 T225 4 T250 4 T275 4 T300 4 T325 4 T350 4 T375 4 T400 4 T425 4 T450 4 T475 4 T500 4 T525 4 T550 4 T575 4 T600 4 T625 4 T650 4 T675 4 T700 4 T725 4 T750 4 T775 4 T800 4 T825 4 T850 4 T875 4 T900 4 T925 4 T950 4 T975 4 T1000 4" fill="none" stroke="#16181d" stroke-width="1.5"/>' + s + "</svg>";
    nav.appendChild(wrap);
  }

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
