// Drawing for the Gift Tree: the tree, its decorations and wrapped gifts, as SVG.
// Everything is drawn from simple shapes, in the same thick-outline cartoon style as aarnavk.co.in.

export const OPTIONS = {
  tree: { fir: "Classic fir", snowy: "Snowy", pink: "Candy pink", gold: "Golden", midnight: "Midnight", mint: "Mint" },
  topper: { star: "⭐ Star", coin: "₹ Coin", snowflake: "❄️ Snowflake", bow: "🎀 Bow", heart: "💛 Heart", none: "None" },
  lights: { warm: "Warm", rainbow: "Rainbow", icy: "Icy blue", candy: "Candy cane", off: "Off" },
  ornaments: { baubles: "Baubles", coins: "Gold coins", candy: "Candy canes", stars: "Stars", mixed: "Mix of all", none: "None" },
  garland: { gold: "Gold", silver: "Silver", red: "Red", none: "None" },
  scene: { night: "Starry night", cozy: "Cozy room", aurora: "Northern lights", dawn: "Pink dawn", mountain: "Mountains" },
  snow: { on: "Falling snow", off: "No snow" },
  pot: { red: "Red", wood: "Wood", white: "White", gold: "Gold", blue: "Blue" },
};
export const WRAP_OPTIONS = {
  paper: ["red", "green", "gold", "blue", "pink", "purple", "white", "teal"],
  pattern: ["plain", "stripes", "dots", "stars", "checks"],
  ribbon: ["gold", "red", "white", "green", "silver", "pink"],
  shape: ["cube", "tall", "wide", "round", "tiny"],
  sticker: ["", "🎄", "⭐", "❄️", "🎅", "🦌", "☃️", "🍪", "💛", "🔔"],
};
export const DEFAULT_LOOK = { tree: "fir", topper: "star", lights: "warm", ornaments: "baubles", garland: "gold", scene: "night", snow: "on", pot: "red" };
export const DEFAULT_WRAP = { paper: "red", pattern: "plain", ribbon: "gold", shape: "cube", sticker: "" };

const INK = "#16181d";
const TREE_COLORS = {
  fir: ["#2fa463", "#1f7f49"], snowy: ["#2b9a62", "#1d7548"], pink: ["#ff9ec9", "#ec6fa8"],
  gold: ["#f2c14e", "#d29a1f"], midnight: ["#33508f", "#23386a"], mint: ["#86e0bd", "#4fc499"],
};
const POT = { red: "#e0464a", wood: "#a0693b", white: "#f4f1ea", gold: "#f2c14e", blue: "#4f8cf0" };
const GARLAND = { gold: "#ffd75e", silver: "#e6ebf2", red: "#ff5a5f" };
const LIGHTS = {
  warm: ["#ffd27a", "#ffe6a6"], rainbow: ["#ff5a5f", "#ffd75e", "#4cd38a", "#4fa3ff", "#c77dff"],
  icy: ["#bfe9ff", "#ffffff", "#8fd3ff"], candy: ["#ff4d5a", "#ffffff"],
};
export const PAPER = { red: "#e0464a", green: "#2fa463", gold: "#f2c14e", blue: "#4f8cf0", pink: "#ff8fc0", purple: "#9b6bf2", white: "#f6f3ec", teal: "#2bb5b0" };
export const RIBBON = { gold: "#ffd75e", red: "#e0464a", white: "#ffffff", green: "#2fa463", silver: "#cfd6df", pink: "#ff8fc0" };
const BAUBLE = ["#e0464a", "#4f8cf0", "#ffd75e", "#c77dff", "#ffffff", "#ff8fc0"];

// Tiers of the tree: top y, bottom y, half width at the bottom.
const TIERS = [
  { top: 70, bottom: 190, hw: 92 },
  { top: 130, bottom: 285, hw: 128 },
  { top: 205, bottom: 385, hw: 168 },
];
const CX = 200;

function rnd(seed) { // small deterministic random generator, so the tree looks the same every time
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function widthAt(t, y) { return t.hw * (y - t.top) / (t.bottom - t.top); }

function tierPath(t, scallops = 5, dip = 14) {
  const left = CX - t.hw, step = (t.hw * 2) / scallops;
  let d = `M${CX} ${t.top} L${left} ${t.bottom}`;
  for (let i = 0; i < scallops; i++) {
    const x1 = left + step * i, x2 = x1 + step;
    d += ` Q${(x1 + x2) / 2} ${t.bottom + dip} ${x2} ${t.bottom}`;
  }
  return d + " Z";
}
function snowCap(t) {
  const y = t.top + (t.bottom - t.top) * 0.34, w = widthAt(t, y);
  let d = `M${CX} ${t.top + 2} L${CX - w} ${y}`;
  const n = 4, step = (w * 2) / n;
  for (let i = 0; i < n; i++) {
    const x1 = CX - w + step * i, x2 = x1 + step;
    d += ` Q${(x1 + x2) / 2} ${y + (i % 2 ? 12 : 18)} ${x2} ${y}`;
  }
  return d + " Z";
}
// Snow resting along a tier's scalloped bottom edge.
function snowRim(t, scallops = 5, dip = 14) {
  const left = CX - t.hw + 4, step = (t.hw * 2 - 8) / scallops, y = t.bottom - 3;
  let d = `M${left} ${y}`;
  for (let i = 0; i < scallops; i++) {
    const x1 = left + step * i, x2 = x1 + step;
    d += ` Q${(x1 + x2) / 2} ${y + dip} ${x2} ${y}`;
  }
  return d;
}
// A drooping string across a tier, as points.
function swag(t, at, sag, n) {
  const y = t.top + (t.bottom - t.top) * at, w = widthAt(t, y) * 0.92;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = CX - w + 2 * w * u;
    pts.push([x, y + sag * 4 * u * (1 - u) - 6 * (u - 0.5)]);
  }
  return pts;
}

function star(cx, cy, r, fill, extra = "") {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    p.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${p.join(" ")}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" ${extra}/>`;
}

function topper(kind) {
  const y = TIERS[0].top - 4;
  switch (kind) {
    case "star": return `<g class="topper">${star(CX, y - 14, 30, "#ffd75e")}</g>`;
    case "coin": return `<g class="topper"><circle cx="${CX}" cy="${y - 16}" r="25" fill="#ffd75e" stroke="${INK}" stroke-width="3"/><circle cx="${CX}" cy="${y - 16}" r="18" fill="none" stroke="${INK}" stroke-width="2" opacity=".35"/><text x="${CX}" y="${y - 6}" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="28" text-anchor="middle" fill="${INK}">₹</text></g>`;
    case "snowflake": {
      let s = "";
      for (let i = 0; i < 6; i++) {
        const a = i * 60;
        s += `<g transform="rotate(${a} ${CX} ${y - 16})"><line x1="${CX}" y1="${y - 16}" x2="${CX}" y2="${y - 44}"/><line x1="${CX}" y1="${y - 34}" x2="${CX - 8}" y2="${y - 42}"/><line x1="${CX}" y1="${y - 34}" x2="${CX + 8}" y2="${y - 42}"/></g>`;
      }
      return `<g class="topper" stroke="${INK}" stroke-width="8" stroke-linecap="round">${s}</g><g class="topper" stroke="#dff4ff" stroke-width="4" stroke-linecap="round">${s}</g>`;
    }
    case "bow": return `<g class="topper" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M${CX} ${y - 14} C${CX - 40} ${y - 46} ${CX - 46} ${y + 4} ${CX} ${y - 14} Z" fill="#e0464a"/><path d="M${CX} ${y - 14} C${CX + 40} ${y - 46} ${CX + 46} ${y + 4} ${CX} ${y - 14} Z" fill="#e0464a"/><path d="M${CX - 4} ${y - 10} L${CX - 18} ${y + 14} M${CX + 4} ${y - 10} L${CX + 18} ${y + 14}" fill="none" stroke-width="6"/><circle cx="${CX}" cy="${y - 14}" r="7" fill="#ff7b80"/></g>`;
    case "heart": return `<g class="topper"><path d="M${CX} ${y + 4} C${CX - 44} ${y - 22} ${CX - 22} ${y - 52} ${CX} ${y - 32} C${CX + 22} ${y - 52} ${CX + 44} ${y - 22} ${CX} ${y + 4} Z" fill="#ffd75e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;
    default: return "";
  }
}

function ornament(kind, x, y, i) {
  switch (kind) {
    case "coins": return `<g><circle cx="${x}" cy="${y}" r="10" fill="#ffd75e" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y + 4.5}" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="12" text-anchor="middle" fill="${INK}">₹</text></g>`;
    case "candy": return `<g stroke-linecap="round" fill="none"><path d="M${x - 2} ${y + 12} L${x - 2} ${y - 4} Q${x - 2} ${y - 12} ${x + 5} ${y - 12} Q${x + 11} ${y - 12} ${x + 11} ${y - 5}" stroke="${INK}" stroke-width="8"/><path d="M${x - 2} ${y + 12} L${x - 2} ${y - 4} Q${x - 2} ${y - 12} ${x + 5} ${y - 12} Q${x + 11} ${y - 12} ${x + 11} ${y - 5}" stroke="#fff" stroke-width="4.5"/><path d="M${x - 2} ${y + 12} L${x - 2} ${y - 4} Q${x - 2} ${y - 12} ${x + 5} ${y - 12} Q${x + 11} ${y - 12} ${x + 11} ${y - 5}" stroke="#e0464a" stroke-width="4.5" stroke-dasharray="3 4"/></g>`;
    case "stars": return star(x, y, 11, ["#ffd75e", "#fff", "#ff8fc0"][i % 3], 'stroke-width="2.5"');
    case "baubles": {
      const c = BAUBLE[i % BAUBLE.length];
      return `<g><rect x="${x - 3.5}" y="${y - 15}" width="7" height="5" rx="1.5" fill="#cfd6df" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10.5" fill="${c}" stroke="${INK}" stroke-width="2.5"/><circle cx="${x - 3.5}" cy="${y - 3.5}" r="2.8" fill="#fff" opacity=".75"/></g>`;
    }
    default: return "";
  }
}

// Where ornaments hang: [tier, across (-1..1), down (0..1)]
const SPOTS = [
  [0, -0.45, 0.62], [0, 0.42, 0.78], [0, 0.05, 0.95],
  [1, -0.62, 0.55], [1, 0.12, 0.5], [1, 0.62, 0.72], [1, -0.25, 0.9],
  [2, -0.72, 0.45], [2, -0.18, 0.4], [2, 0.42, 0.48], [2, 0.78, 0.82], [2, -0.5, 0.85], [2, 0.15, 0.92],
];

export function treeSVG(look, { gifts = [], idPrefix = "t" } = {}) {
  const L = { ...DEFAULT_LOOK, ...look };
  const [fill, shade] = TREE_COLORS[L.tree] || TREE_COLORS.fir;
  const r = rnd(idPrefix);
  let s = "";
  // pot and trunk
  s += `<rect x="${CX - 16}" y="372" width="32" height="34" fill="#7a4a24" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M${CX - 48} 398 L${CX + 48} 398 L${CX + 38} 446 L${CX - 38} 446 Z" fill="${POT[L.pot]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<rect x="${CX - 54}" y="392" width="108" height="14" rx="4" fill="${POT[L.pot]}" stroke="${INK}" stroke-width="3"/>`;
  // tiers, bottom first
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const t = TIERS[i];
    s += `<path d="${tierPath(t)}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += `<path d="M${CX} ${t.top} L${CX + t.hw} ${t.bottom} L${CX + 10} ${t.bottom + 6} Z" fill="${shade}" opacity=".55"/>`;
    if (L.tree === "snowy") {
      const rim = snowRim(t);
      s += `<path d="${rim}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="${rim}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
      if (i === 0) s += `<path d="${snowCap(t)}" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    }
  }
  // garland
  if (L.garland !== "none") {
    for (const [ti, at, sag] of [[0, 0.55, 16], [1, 0.42, 22], [2, 0.36, 26]]) {
      const pts = swag(TIERS[ti], at, sag, 14);
      const d = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L");
      s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path d="${d}" fill="none" stroke="${GARLAND[L.garland]}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 5"/>`;
    }
  }
  // ornaments
  if (L.ornaments !== "none") {
    const kinds = ["baubles", "coins", "candy", "stars"];
    SPOTS.forEach(([ti, u, v], i) => {
      const t = TIERS[ti], y = t.top + (t.bottom - t.top) * v, x = CX + u * widthAt(t, y) * 0.82;
      s += ornament(L.ornaments === "mixed" ? kinds[i % 4] : L.ornaments, x, y, i);
    });
  }
  // lights
  if (L.lights !== "off") {
    const cols = LIGHTS[L.lights];
    let n = 0;
    for (const [ti, at, sag, count] of [[0, 0.8, 14, 6], [1, 0.72, 18, 8], [2, 0.66, 22, 11]]) {
      const pts = swag(TIERS[ti], at, sag, count);
      const d = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L");
      s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".7"/>`;
      pts.slice(1, -1).forEach(([x, y]) => {
        const c = cols[n % cols.length];
        s += `<circle class="bulb" cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" r="5.2" fill="${c}" stroke="${INK}" stroke-width="1.8" style="--glow:${c};animation-delay:${(r() * 2.4).toFixed(2)}s"/>`;
        n++;
      });
    }
  }
  s += topper(L.topper);
  // gifts
  s += giftsLayer(gifts, idPrefix);
  return `<svg class="tree-svg" viewBox="0 0 400 520" role="img" aria-label="A decorated Christmas tree${gifts.length ? ` with ${gifts.length} gift${gifts.length === 1 ? "" : "s"} under it` : ""}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="200" cy="452" rx="196" ry="30" fill="#000" opacity=".12"/>${s}</svg>`;
}

/* ---------------- gifts ---------------- */

const SHAPES = { cube: [40, 36], tall: [30, 52], wide: [58, 30], round: [40, 38], tiny: [26, 22] };

function patternDef(id, w) {
  const paper = PAPER[w.paper] || PAPER.red;
  const dark = "rgba(22,24,29,.28)", light = "rgba(255,255,255,.75)";
  const ink = w.paper === "white" || w.paper === "gold" ? dark : light;
  switch (w.pattern) {
    case "stripes": return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="${paper}"/><rect width="4" height="10" fill="${ink}"/></pattern>`;
    case "dots": return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${paper}"/><circle cx="5" cy="5" r="2" fill="${ink}"/></pattern>`;
    case "stars": return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${paper}"/><text x="7" y="10" font-size="8" text-anchor="middle" fill="${ink}">★</text></pattern>`;
    case "checks": return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${paper}"/><rect width="6" height="6" fill="${ink}" opacity=".6"/><rect x="6" y="6" width="6" height="6" fill="${ink}" opacity=".6"/></pattern>`;
    default: return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${paper}"/></pattern>`;
  }
}

// One gift. (x, base) is the bottom-centre. Lid and body are separate groups so they can be animated.
export function giftSVG(wrap, x, base, scale = 1, id = "g") {
  const w = { ...DEFAULT_WRAP, ...wrap };
  const [W, H] = SHAPES[w.shape] || SHAPES.cube;
  const pid = `p-${String(id).replace(/[^a-z0-9-]/gi, "")}`;
  const rib = RIBBON[w.ribbon] || RIBBON.gold;
  const lidH = Math.max(7, H * 0.2), bodyTop = -H + lidH - 2;
  let body, lid;
  if (w.shape === "round") {
    body = `<path d="M${-W / 2} ${bodyTop} L${-W / 2} -6 Q0 6 ${W / 2} -6 L${W / 2} ${bodyTop} Z" fill="url(#${pid})" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="-3.5" y="${bodyTop}" width="7" height="${-bodyTop}" fill="${rib}" stroke="${INK}" stroke-width="1.6"/>`;
    lid = `<ellipse cx="0" cy="${bodyTop}" rx="${W / 2 + 3}" ry="${lidH * 0.75}" fill="url(#${pid})" stroke="${INK}" stroke-width="2.5"/>`;
  } else {
    body = `<rect x="${-W / 2}" y="${bodyTop}" width="${W}" height="${-bodyTop}" rx="2" fill="url(#${pid})" stroke="${INK}" stroke-width="2.5"/>
      <rect x="-3.5" y="${bodyTop}" width="7" height="${-bodyTop}" fill="${rib}" stroke="${INK}" stroke-width="1.6"/>`;
    lid = `<rect x="${-W / 2 - 3}" y="${-H}" width="${W + 6}" height="${lidH}" rx="2.5" fill="url(#${pid})" stroke="${INK}" stroke-width="2.5"/>
      <rect x="-3.5" y="${-H}" width="7" height="${lidH}" fill="${rib}" stroke="${INK}" stroke-width="1.6"/>`;
  }
  const top = w.shape === "round" ? bodyTop - lidH * 0.6 : -H;
  const bow = `<g class="bow"><path d="M0 ${top} C-16 ${top - 16} -20 ${top + 2} 0 ${top} Z M0 ${top} C16 ${top - 16} 20 ${top + 2} 0 ${top} Z" fill="${rib}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="${top}" r="3.5" fill="${rib}" stroke="${INK}" stroke-width="1.8"/></g>`;
  const sticker = w.sticker ? `<text x="${W / 4}" y="${bodyTop / 2 + 2}" font-size="${Math.min(14, W / 3)}" text-anchor="middle" dominant-baseline="middle">${esc(w.sticker)}</text>` : "";
  return `<g class="gift" transform="translate(${x.toFixed(1)} ${base.toFixed(1)}) scale(${scale})">
    <defs>${patternDef(pid, w)}</defs>
    <ellipse cx="0" cy="1" rx="${W / 2 + 4}" ry="4" fill="#000" opacity=".18"/>
    <g class="g-body">${body}${sticker}</g>
    <g class="g-lid">${lid}${bow}</g>
  </g>`;
}

// Arrange gifts on the floor around the pot. Returns SVG; extra gifts become a "+N" tag.
const ROWS = [
  { base: 440, xs: [96, 304, 52, 348, 138, 262] },
  { base: 470, xs: [200, 150, 250, 100, 300, 50, 350] },
  { base: 504, xs: [175, 225, 125, 275, 75, 325, 30, 370] },
];
export function giftsLayer(gifts, prefix = "t") {
  if (!gifts.length) return "";
  const slots = [];
  ROWS.forEach((row) => row.xs.forEach((x) => slots.push({ x, base: row.base })));
  const shown = gifts.slice(-slots.length);
  const r = rnd(prefix + gifts.length);
  let s = "";
  shown.forEach((g, i) => {
    const slot = slots[i];
    const jx = (r() - 0.5) * 12;
    const scale = gifts.length <= 6 ? 1.6 : gifts.length <= 13 ? 1.35 : 1.1;
    s += `<g class="gift-slot${g.opened ? " opened" : ""}" data-id="${esc(g.id)}" tabindex="0" role="button" aria-label="${esc(g.from ? "Gift from " + g.from : "Gift from a Secret Santa")}">${giftSVG(g.wrap, slot.x + jx, slot.base, scale, prefix + "-" + g.id)}</g>`;
  });
  if (gifts.length > shown.length) {
    s += `<g><rect x="300" y="482" width="88" height="30" rx="15" fill="#ffd75e" stroke="${INK}" stroke-width="2.5"/><text x="344" y="502" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="14" text-anchor="middle" fill="${INK}">+${gifts.length - shown.length} more</text></g>`;
  }
  return s;
}

/* A sneaky Santa (facing right, tiptoeing, finger to his lips) for gift deliveries.
   Original drawing, viewBox 0 0 170 200. Classes used by tree.css: santa-bob, santa-leg l1/l2, santa-eyes. */
export function santaSVG() {
  const K = 'stroke="#1b1d24" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
  const fur = (d) => `<path d="${d}" fill="url(#sx-fur)" ${K}/>`;
  return `<svg class="santa-svg" viewBox="0 0 170 200" aria-hidden="true">
  <defs>
    <linearGradient id="sx-coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".55" stop-color="#e23b44"/><stop offset="1" stop-color="#b52531"/></linearGradient>
    <linearGradient id="sx-pants" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8333e"/><stop offset="1" stop-color="#a81f2b"/></linearGradient>
    <linearGradient id="sx-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6ef"/></linearGradient>
    <radialGradient id="sx-skin" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe2cc"/><stop offset="1" stop-color="#f0b18c"/></radialGradient>
    <linearGradient id="sx-sack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d39a5a"/><stop offset="1" stop-color="#94602f"/></linearGradient>
    <linearGradient id="sx-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#f4c542"/><stop offset="1" stop-color="#c8901c"/></linearGradient>
    <linearGradient id="sx-boot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d47"/><stop offset="1" stop-color="#15161b"/></linearGradient>
  </defs>
  <g class="santa-bob">
    <!-- sack on his back, with toys peeking out -->
    <g>
      
      <path d="M35 54 C31 46 34 40 39 38" fill="none" stroke="#1b1d24" stroke-width="7" stroke-linecap="round"/>
      <path d="M35 54 C31 46 34 40 39 38" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M35 54 C31 46 34 40 39 38" fill="none" stroke="#e23b44" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="3 4"/>
      <rect x="42" y="42" width="15" height="13" rx="2" fill="#4f8cf0" ${K} transform="rotate(12 49 48)"/>
      <path d="M49 41 L50 56 M42 49 L57 51" stroke="#ffd75e" stroke-width="2.4" transform="rotate(12 49 48)"/>
      <circle cx="28" cy="52" r="6" fill="#b9814b" ${K}/><circle cx="28" cy="52" r="2.6" fill="#e9b98a"/>
      <path d="M22 58 C6 78 4 126 26 140 C48 154 76 142 78 116 C80 92 66 66 50 54 C40 48 30 50 22 58 Z" fill="url(#sx-sack)" ${K}/>
      <path d="M26 66 C34 60 46 60 54 66" fill="none" stroke="#7b4f26" stroke-width="2"/>
      <path d="M14 96 C12 112 18 128 30 134" fill="none" stroke="#f0c48f" stroke-width="2.4" opacity=".6"/>
      <g transform="rotate(-10 40 112)"><rect x="30" y="102" width="22" height="18" rx="4" fill="#6f9b4f" ${K}/>
        <path d="M33 105 h16 M33 117 h16 M33 105 v12 M49 105 v12" stroke="#e8f3d8" stroke-width="1.3" stroke-dasharray="2.2 2.2" fill="none"/></g>
      <path d="M30 56 C36 52 46 52 52 57" fill="none" stroke="#7b4f26" stroke-width="5" stroke-linecap="round"/>
    </g>

    <!-- back leg, on tiptoe -->
    <g class="santa-leg l2">
      <path d="M70 150 L66 172" stroke="#1b1d24" stroke-width="17" stroke-linecap="round"/>
      <path d="M70 150 L66 172" stroke="url(#sx-pants)" stroke-width="12" stroke-linecap="round"/>
      <path d="M56 174 C56 168 62 166 70 166 C76 166 80 170 80 176 C80 184 70 188 60 186 C55 185 54 180 56 174 Z" fill="url(#sx-boot)" ${K}/>
      ${fur("M57 168 C62 163 72 163 77 167 C78 171 76 173 74 173 C68 170 62 170 58 173 C55 172 55 170 57 168 Z")}
    </g>

    <!-- back arm, gripping the sack -->
    <path d="M78 96 C68 88 60 76 56 62" fill="none" stroke="#1b1d24" stroke-width="19" stroke-linecap="round"/>
    <path d="M78 96 C68 88 60 76 56 62" fill="none" stroke="url(#sx-coat)" stroke-width="13.5" stroke-linecap="round"/>
    <circle cx="55" cy="58" r="8.5" fill="url(#sx-fur)" ${K}/>
    <path d="M50 54 C54 51 60 52 62 56" fill="none" stroke="#1b1d24" stroke-width="1.6"/>

    <!-- coat -->
    <path d="M62 152 C52 128 56 98 74 84 C92 70 122 76 132 100 C140 120 136 142 128 154 Z" fill="url(#sx-coat)" ${K}/>
    <path d="M78 92 C72 104 70 122 74 140" fill="none" stroke="#ff9a9a" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    <path d="M110 84 C120 98 124 126 118 152" fill="none" stroke="#1b1d24" stroke-width="13" stroke-linecap="round"/>
    <path d="M110 84 C120 98 124 126 118 152" fill="none" stroke="url(#sx-fur)" stroke-width="8.5" stroke-linecap="round"/>
    <!-- belt -->
    <path d="M58 122 C80 130 112 132 136 122 L136 132 C112 142 80 140 59 132 Z" fill="#23252d" ${K}/>
    <rect x="104" y="122" width="17" height="16" rx="3" fill="url(#sx-gold)" ${K}/>
    <rect x="109" y="127" width="7" height="6" rx="1.2" fill="#23252d"/>
    <path d="M106.5 125 l4 0" stroke="#fffbe0" stroke-width="1.6" stroke-linecap="round"/>
    <!-- fluffy hem -->
    ${fur("M58 146 C56 152 60 158 66 157 C68 162 76 163 79 159 C83 164 91 164 94 159 C98 164 106 164 109 159 C113 163 121 162 123 157 C129 158 133 152 130 146 C108 152 80 152 58 146 Z")}

    <!-- front leg, stepping softly -->
    <g class="santa-leg l1">
      <path d="M104 156 L110 174" stroke="#1b1d24" stroke-width="17" stroke-linecap="round"/>
      <path d="M104 156 L110 174" stroke="url(#sx-pants)" stroke-width="12" stroke-linecap="round"/>
      <path d="M100 178 C100 171 106 168 114 168 C124 168 132 172 132 179 C132 185 122 188 110 187 C103 187 100 184 100 178 Z" fill="url(#sx-boot)" ${K}/>
      <path d="M118 172 C123 172 127 174 128 177" fill="none" stroke="#6b6f7b" stroke-width="1.6" stroke-linecap="round"/>
      ${fur("M101 171 C106 166 116 166 121 170 C122 174 120 176 118 176 C112 173 106 173 102 176 C99 175 99 173 101 171 Z")}
    </g>

    <!-- head -->
    <g>
      <circle cx="84" cy="54" r="6.5" fill="url(#sx-skin)" ${K}/>
      <circle cx="106" cy="52" r="23" fill="url(#sx-skin)" ${K}/>
      <ellipse cx="118" cy="60" rx="6" ry="4" fill="#ff8f8f" opacity=".55"/>
      <ellipse cx="94" cy="60" rx="5" ry="3.5" fill="#ff8f8f" opacity=".45"/>
      <!-- beard -->
      <path d="M84 58 C80 70 84 84 92 90 C96 98 106 100 112 96 C120 100 130 94 130 86 C136 80 134 68 130 58 C124 66 114 70 106 70 C96 70 88 66 84 58 Z" fill="url(#sx-fur)" ${K}/>
      <path d="M92 78 q4 4 2 9 M102 84 q4 4 1 9 M114 84 q4 3 2 8 M123 78 q3 4 1 8" fill="none" stroke="#c7d1dd" stroke-width="1.8" stroke-linecap="round"/>
      <!-- shifty eyes looking back over his shoulder -->
      <g class="santa-eyes">
        <ellipse cx="104" cy="47" rx="4.2" ry="4.6" fill="#fff" stroke="#1b1d24" stroke-width="1.6"/>
        <ellipse cx="119" cy="47" rx="4.2" ry="4.6" fill="#fff" stroke="#1b1d24" stroke-width="1.6"/>
        <circle cx="102.4" cy="48" r="2.3" fill="#1b1d24"/><circle cx="117.4" cy="48" r="2.3" fill="#1b1d24"/>
        <circle cx="101.7" cy="47.2" r=".8" fill="#fff"/><circle cx="116.7" cy="47.2" r=".8" fill="#fff"/>
      </g>
      <path d="M99.5 45 C101 42 106 41.5 108.5 44.5 L108.5 46 C105 44 102 44.4 99.5 46.4 Z" fill="#f0b18c"/>
      <path d="M114.5 44.5 C117 41.5 122 42 123.5 45 L123.5 46.4 C121 44.4 118 44 114.5 46 Z" fill="#f0b18c"/>
      <path d="M98 40 C101 36 107 36 110 39 M113 39 C116 36 122 36 125 40" fill="none" stroke="#1b1d24" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M98 40 C101 36 107 36 110 39 M113 39 C116 36 122 36 125 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <!-- nose and moustache -->
      <path d="M99 66 C94 66 90 62 92 58 C98 60 104 60 110 58 C116 60 122 60 128 58 C130 62 126 66 121 66 C116 67 113 64 110 62 C107 64 104 67 99 66 Z" fill="url(#sx-fur)" ${K}/>
      <circle cx="111" cy="56" r="5.2" fill="#f59a8c" ${K}/>
      <circle cx="109.4" cy="54.4" r="1.5" fill="#fff" opacity=".8"/>
      <!-- floppy hat -->
      <path d="M84 38 C82 22 92 10 106 8 C92 6 78 12 70 24 C66 30 64 36 66 40 L74 40 C74 32 80 26 88 24 C84 28 84 34 84 38 Z M84 38 C84 22 96 10 110 9 C124 9 134 20 133 36 Z" fill="url(#sx-coat)" ${K}/>
      <path d="M92 26 C98 18 108 15 118 17" fill="none" stroke="#ff9a9a" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
      ${fur("M64 34 C58 34 56 40 58 44 C56 48 60 54 65 52 C68 56 75 54 75 49 C79 46 77 38 72 37 C70 33 66 32 64 34 Z")}
      ${fur("M80 38 C78 30 84 27 88 30 C92 26 98 27 100 30 C104 26 110 27 112 30 C116 26 122 27 124 31 C128 28 134 30 133 36 C136 40 133 45 128 44 C112 40 96 41 84 45 C79 45 78 41 80 38 Z")}
    </g>

    <!-- front arm: hugging a wrapped present -->
    <path d="M112 100 C126 104 132 112 128 122" fill="none" stroke="#1b1d24" stroke-width="19" stroke-linecap="round"/>
    <path d="M112 100 C126 104 132 112 128 122" fill="none" stroke="url(#sx-coat)" stroke-width="13.5" stroke-linecap="round"/>
    <g transform="rotate(-8 136 112)">
      <rect x="122" y="96" width="30" height="27" rx="3" fill="#2fa463" ${K}/>
      <path d="M137 96 v27 M122 109.5 h30" stroke="#ffd75e" stroke-width="4.5"/>
      <path d="M137 96 v27 M122 109.5 h30" stroke="#1b1d24" stroke-width="1" opacity=".25"/>
      <path d="M137 96 C130 86 122 90 127 95 C129 97 133 97 137 96 C141 86 150 89 146 95 C144 97 140 97 137 96 Z" fill="#ffd75e" ${K}/>
      <circle cx="137" cy="96" r="3" fill="#f4c542" ${K}/>
      <path d="M126 100 l5 0" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    </g>
    <path d="M122 118 C121 113 125 109 130 110 C135 111 137 116 135 121 C133 125 125 125 122 118 Z" fill="url(#sx-fur)" ${K}/>
    <path d="M118 124 C121 120 127 119 131 121" fill="none" stroke="#1b1d24" stroke-width="11" stroke-linecap="round"/>
    <path d="M118 124 C121 120 127 119 131 121" fill="none" stroke="url(#sx-fur)" stroke-width="6.5" stroke-linecap="round"/>
  </g></svg>`;
}
