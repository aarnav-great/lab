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

/* A sneaky Santa (facing right) for gift deliveries. Original drawing, viewBox 0 0 120 150. */
export function santaSVG() {
  const L = 'stroke="#16181d" stroke-width="2.5" stroke-linejoin="round"';
  return `<svg class="santa-svg" viewBox="0 0 120 150" aria-hidden="true">
  <g class="santa-bob">
    <path d="M14 70 C1 80 3 110 21 115 C39 120 53 104 47 82 C43 69 27 63 14 70Z" fill="#a8743f" ${L}/>
    <path d="M22 84 C28 92 36 92 42 86" fill="none" stroke="#7a5229" stroke-width="2"/>
    <path d="M24 67 L31 58 L38 66" fill="#a8743f" ${L}/>
    <rect x="15" y="92" width="9" height="9" rx="2" fill="#e0464a" ${L} transform="rotate(-12 19 96)"/>
    <g class="santa-leg l1"><rect x="45" y="110" width="12" height="20" fill="#e0464a" ${L}/><ellipse cx="55" cy="133" rx="11" ry="6" fill="#16181d"/></g>
    <g class="santa-leg l2"><rect x="67" y="110" width="12" height="20" fill="#c93a3e" ${L}/><ellipse cx="77" cy="133" rx="11" ry="6" fill="#16181d"/></g>
    <path d="M34 113 C30 80 44 62 66 62 C88 62 99 84 94 113 Z" fill="#e0464a" ${L}/>
    <rect x="32" y="106" width="64" height="11" rx="5.5" fill="#fff" ${L}/>
    <rect x="36" y="88" width="58" height="9" fill="#16181d"/>
    <rect x="59" y="86" width="13" height="13" rx="2.5" fill="none" stroke="#ffd75e" stroke-width="3"/>
    <path d="M44 74 C38 84 40 96 48 100" fill="none" stroke="#16181d" stroke-width="13" stroke-linecap="round"/>
    <path d="M44 74 C38 84 40 96 48 100" fill="none" stroke="#e0464a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="72" cy="42" r="16" fill="#f7c9a3" ${L}/>
    <path d="M56 43 C55 63 69 72 77 67 C88 69 93 56 89 43 C84 52 62 52 56 43Z" fill="#fff" ${L}/>
    <path d="M67 50 q6 -5 11 0 q6 -5 11 0" fill="#fff" ${L}/>
    <circle cx="80" cy="45" r="3.6" fill="#f08a8a" ${L}/>
    <g class="santa-eyes"><ellipse cx="74" cy="37" rx="1.9" ry="2.5" fill="#16181d"/><ellipse cx="84" cy="37" rx="1.9" ry="2.5" fill="#16181d"/></g>
    <path d="M71 31 q3 -3 6 -1 M81 31 q3 -3 6 -1" fill="none" stroke="#16181d" stroke-width="2" stroke-linecap="round"/>
    <path d="M54 33 C58 15 80 9 96 18 C103 22 105 29 104 35 C99 29 93 28 89 31 Z" fill="#e0464a" ${L}/>
    <rect x="52" y="28" width="40" height="10" rx="5" fill="#fff" ${L}/>
    <circle cx="104" cy="37" r="5.5" fill="#fff" ${L}/>
    <path d="M86 78 C98 72 100 62 92 55" fill="none" stroke="#16181d" stroke-width="13" stroke-linecap="round"/>
    <path d="M86 78 C98 72 100 62 92 55" fill="none" stroke="#e0464a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="90" cy="54" r="6.5" fill="#2fa463" ${L}/>
    <path d="M90 48 L90 40" stroke="#2fa463" stroke-width="4" stroke-linecap="round"/>
  </g></svg>`;
}
