// Gift Tree: make a tree, share it, friends leave wrapped gifts, the owner unwraps them on Christmas Day.
import { OPTIONS, WRAP_OPTIONS, DEFAULT_LOOK, DEFAULT_WRAP, PAPER, RIBBON, treeSVG, giftSVG, santaSVG } from "./art.js";

const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8787/api" : "/api";
const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const treeId = params.get("t");
const KEYS = "gift-tree-keys";
const SEEN = "gift-tree-seen";

/* ---------------- small helpers ---------------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const keys = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {}; } catch { return {}; } };
const saveKey = (id, key, name) => { const k = keys(); k[id] = { key, name }; localStorage.setItem(KEYS, JSON.stringify(k)); };
const shareUrl = (id) => `${location.origin}/tree/?t=${id}`;
const ownerUrl = (id, key) => `${shareUrl(id)}#k=${key}`;

async function api(path, { body, key } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (key) { headers["X-Owner-Key"] = key; headers["X-Owner-TZ"] = tz(); }
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}
function toast(msg, ms = 3200) {
  document.querySelectorAll(".toast2").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast2"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}
async function copy(text, label = "Link copied!") {
  try { await navigator.clipboard.writeText(text); toast("📋 " + label); } catch { prompt("Copy this:", text); }
}
function countdown(ms) {
  if (ms <= 0) return "Open now!";
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60;
  return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
}
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"; } catch { return "Asia/Kolkata"; } };

/* ---------------- falling snow ---------------- */
function snow(scene, on) {
  scene.querySelector("canvas.snow")?.remove();
  if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas");
  c.className = "snow"; scene.append(c);
  const ctx = c.getContext("2d");
  let flakes = [], w, h;
  const size = () => { w = c.width = scene.clientWidth * devicePixelRatio; h = c.height = scene.clientHeight * devicePixelRatio; };
  size(); new ResizeObserver(size).observe(scene);
  for (let i = 0; i < 70; i++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, s: .2 + Math.random() * .5, d: Math.random() * 6 });
  (function tick(t) {
    if (!c.isConnected) return;
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = "rgba(255,255,255,.9)";
    for (const f of flakes) {
      f.y += f.s / 400; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      const x = (f.x + Math.sin(t / 1600 + f.d) * 0.01) * w;
      ctx.beginPath(); ctx.arc(x, f.y * h, f.r * devicePixelRatio, 0, 7); ctx.fill();
    }
    requestAnimationFrame(tick);
  })(0);
}
function paintScene(scene, look, gifts, prefix) {
  scene.dataset.scene = look.scene;
  scene.querySelector(".tree-svg")?.remove();
  scene.insertAdjacentHTML("afterbegin", treeSVG(look, { gifts, idPrefix: prefix }));
  if ((scene.dataset.snow || "") !== look.snow) { scene.dataset.snow = look.snow; snow(scene, look.snow === "on"); }
}

// The consent box appears (and becomes required) once an email address is typed.
function consentToggle(form) {
  const box = form.querySelector(".consent"), cb = box.querySelector("input");
  const sync = () => { const on = !!form.email.value.trim(); box.hidden = !on; cb.required = on; };
  form.email.addEventListener("input", sync); sync();
}
const fmtDate = (ms) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

/* ---------------- sneaky Santa ---------------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function sneakySanta(scene, ids) {
  const slots = ids.map((id) => scene.querySelector(`.gift-slot[data-id="${CSS.escape(id)}"]`)).filter(Boolean);
  if (!slots.length) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { slots.forEach((g) => g.classList.add("new")); return; }
  slots.forEach((g) => g.classList.add("pending"));
  const r = scene.getBoundingClientRect();
  if (r.top < 60 || r.bottom > innerHeight) {
    const top = scrollY + r.top - Math.max(70, (innerHeight - r.height) / 2) + Math.max(0, r.height - innerHeight + 70);
    scrollTo({ top: Math.max(0, top), behavior: "smooth" }); await wait(700);
  }
  const santa = document.createElement("div");
  santa.className = "santa walk";
  santa.innerHTML = santaSVG() + '<span class="shh">Shh… 🤫</span>';
  scene.append(santa);
  // stop just left of the left-most new gift, so he doesn't hide it
  const box = scene.getBoundingClientRect(), sw = santa.offsetWidth, off = -sw - 24;
  const giftLeft = Math.min(...slots.map((g) => g.getBoundingClientRect().left - box.left));
  const stop = Math.max(4, Math.min(giftLeft - sw * 0.8, box.width * 0.5 - sw));
  const move = (a, b, ms, easing) => santa.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: ms, easing, fill: "forwards" }).finished;
  try {
    await move(off, stop, 2300, "cubic-bezier(.35,.1,.45,1)");
    santa.classList.replace("walk", "look");
    await wait(650);
    santa.querySelector(".shh").classList.add("on");
    for (const g of slots) { g.classList.remove("pending"); g.classList.add("new"); await wait(260); }
    await wait(900);
    santa.querySelector(".shh").classList.remove("on");
    santa.classList.add("back", "walk");
    await move(stop, off, 1200, "cubic-bezier(.5,0,.8,.6)");
  } finally {
    slots.forEach((g) => g.classList.remove("pending"));
    santa.remove();
  }
}

/* ---------------- option pickers ---------------- */
const LOOK_GROUPS = [
  ["tree", "Tree"], ["topper", "On top"], ["lights", "Lights"], ["ornaments", "Ornaments"],
  ["garland", "Tinsel"], ["pot", "Pot"], ["scene", "Background"], ["snow", "Snow"],
];
function lookPicker(look, onChange) {
  const wrap = document.createElement("div");
  wrap.className = "opts";
  wrap.innerHTML = LOOK_GROUPS.map(([k, label]) => `<div class="opt"><h3>${label}</h3><div class="row">${Object.entries(OPTIONS[k]).map(([v, name]) =>
    `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${look[k] === v}">${esc(name)}</button>`).join("")}</div></div>`).join("");
  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (!b) return;
    look[b.dataset.k] = b.dataset.v;
    wrap.querySelectorAll(`button[data-k="${b.dataset.k}"]`).forEach((x) => x.setAttribute("aria-pressed", x === b));
    onChange(look);
  });
  return wrap;
}
const WRAP_LABELS = { paper: "Wrapping paper", pattern: "Pattern", ribbon: "Ribbon", shape: "Box", sticker: "Sticker" };
const NAMES = { cube: "Cube", tall: "Tall", wide: "Wide", round: "Round", tiny: "Tiny", plain: "Plain", stripes: "Stripes", dots: "Dots", stars: "Stars", checks: "Checks" };
function wrapPicker(wrap, onChange) {
  const el = document.createElement("div");
  el.className = "opts";
  el.innerHTML = Object.keys(WRAP_LABELS).map((k) => `<div class="opt"><h3>${WRAP_LABELS[k]}</h3><div class="row">${WRAP_OPTIONS[k].map((v) => {
    if (k === "paper" || k === "ribbon") return `<button type="button" class="swatch" data-k="${k}" data-v="${v}" aria-pressed="${wrap[k] === v}" aria-label="${v}" title="${v}" style="background:${(k === "paper" ? PAPER : RIBBON)[v]}"></button>`;
    if (k === "sticker") return `<button type="button" class="emoji" data-k="${k}" data-v="${v}" aria-pressed="${wrap[k] === v}" aria-label="${v || "No sticker"}">${v || "∅"}</button>`;
    return `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${wrap[k] === v}">${NAMES[v]}</button>`;
  }).join("")}</div></div>`).join("");
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (!b) return;
    wrap[b.dataset.k] = b.dataset.v;
    el.querySelectorAll(`button[data-k="${b.dataset.k}"]`).forEach((x) => x.setAttribute("aria-pressed", x === b));
    onChange(wrap);
  });
  return el;
}

/* ---------------- modal ---------------- */
function modal(html, { narrow } = {}) {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet${narrow ? " narrow" : ""}" role="dialog" aria-modal="true"><button class="x" aria-label="Close">✕</button>${html}</div>`;
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => e.key === "Escape" && close();
  m.addEventListener("click", (e) => { if (e.target === m || e.target.closest(".x")) close(); });
  document.addEventListener("keydown", onKey);
  document.body.append(m);
  m.querySelector("input, textarea, button:not(.x)")?.focus({ preventScroll: true });
  return { el: m, close };
}

/* ======================================================================
   1) No tree in the address: make a new one
   ====================================================================== */
const CLOSED = true; // Gift Tree 2026 is over: no new trees or gifts

function closedView() {
  document.title = "Gift Tree 2026 (closed) | Aarnav's Lab";
  const mine = Object.entries(keys());
  app.innerHTML = `
    <section class="gt-head"><div><h1>🎄 Gift Tree <span class="hl">2026</span> is closed</h1>
      <p>Thank you to everyone who planted a tree and left gifts this Christmas! New trees and gifts are closed for this year.</p></div></section>
    <div class="gt-grid">
      <div class="scene" id="scene"></div>
      <div class="card">
        <h2 style="margin-top:0">Have a tree? 🎁</h2>
        <p>You can still open your gifts until <b>31 January</b>, when every tree is deleted for good. Open your tree with the private link you saved when you made it${mine.length ? ", or pick it below" : ""}.</p>
        ${mine.length ? `<div class="mine"><h3 class="label">Your trees</h3>${mine.map(([id, v]) => `<a href="${esc(ownerUrl(id, v.key))}">🎄 ${esc(v.name || id)} →</a>`).join("")}</div>` : ""}
        <p class="muted-note" style="margin-top:22px">See you next Christmas! Meanwhile, check out the rest of the <a href="/">Lab</a>. · <a href="/privacy/">Privacy</a></p>
      </div>
    </div>`;
  paintScene($("#scene"), { ...DEFAULT_LOOK }, [], "closed");
}

function createView() {
  if (CLOSED) return closedView();
  document.title = "Gift Tree: make yours | Aarnav's Lab";
  const look = { ...DEFAULT_LOOK };
  const mine = Object.entries(keys());
  app.innerHTML = `
    <section class="gt-head"><div><h1>🎄 Make your <span class="hl">Gift Tree</span></h1>
      <p>Decorate a tree, share the link, and friends leave wrapped gifts with secret notes. They unwrap on Christmas Day.</p></div></section>
    <div class="gt-grid">
      <div class="scene" id="scene"></div>
      <div class="card">
        <div id="picker"></div>
        <form class="form" id="make" style="margin-top:22px">
          <label class="field">Your name<input name="ownerName" maxlength="40" required autocomplete="given-name" placeholder="e.g. Riya"></label>
          <label class="field">Tree name <small>(optional)</small><input name="name" maxlength="40" placeholder="e.g. Riya's cosy tree"></label>
          <label class="field">Email for gift alerts <small>(optional: we'll email you when a gift arrives, from no-reply@aarnavk.co.in)</small>
            <input name="email" type="email" maxlength="120" autocomplete="email" placeholder="you@example.com"></label>
          <label class="check consent" hidden><input type="checkbox" name="consent"> <span>Yes, email me gift alerts. I'm 18 or older, or a parent or guardian has said it's OK. <a href="/privacy/" target="_blank">Privacy</a></span></label>
          <p class="err" id="err"></p>
          <div class="actions"><button class="btn" type="submit">🌱 Plant my tree</button></div>
          <p class="muted-note">We store your name, tree, and email (if you add one) only to run your tree and send gift alerts. Gifts are private: only you can read them, from 25 December. You can turn alerts off or delete your tree any time, and everything is deleted automatically on 31 January. <a href="/privacy/">Privacy</a></p>
        </form>
        ${mine.length ? `<div class="mine"><h3 class="label">Your trees</h3>${mine.map(([id, v]) => `<a href="${esc(ownerUrl(id, v.key))}">🎄 ${esc(v.name || id)} →</a>`).join("")}</div>` : ""}
      </div>
    </div>`;
  const scene = $("#scene");
  const paint = () => paintScene(scene, look, [], "new");
  $("#picker").append(lookPicker(look, paint));
  consentToggle($("#make"));
  paint();
  $("#make").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true; $("#err").textContent = "";
    try {
      const r = await api("/tree", { body: { ownerName: f.get("ownerName"), name: f.get("name"), email: f.get("email"), consent: f.get("consent") === "on", tz: tz(), look } });
      const name = f.get("name") || `${f.get("ownerName")}'s tree`;
      saveKey(r.id, r.key, name);
      history.replaceState(null, "", `?t=${r.id}`);
      await treeView(r.id);
      createdModal(r, !!f.get("email"));
    } catch (err) { $("#err").textContent = err.message; btn.disabled = false; }
  });
}

function createdModal(r, emailed) {
  const { el } = modal(`
    <h2>🎉 Your tree is planted!</h2>
    <div class="form">
      <label class="field">Share this link with friends so they can leave gifts
        <span class="linkbox"><input readonly value="${esc(shareUrl(r.id))}"><button class="btn" data-copy="share">Copy</button></span></label>
      <div class="warn"><b>🔑 Save your private link.</b> It's the only way to open your gifts on Christmas Day${emailed ? " (we've also emailed it to you)" : ""}. Don't share it.
        <span class="linkbox" style="margin-top:8px"><input readonly value="${esc(ownerUrl(r.id, r.key))}"><button class="btn ghost" data-copy="owner">Copy</button></span></div>
      ${emailed ? `<p class="muted-note">📬 Check your inbox and tap <b>"Yes, send me gift alerts"</b> to turn on emails.</p>` : ""}
      <div class="actions"><button class="btn" data-share>📤 Share now</button><button class="btn ghost" data-done>Done</button></div>
    </div>`, { narrow: true });
  el.addEventListener("click", (e) => {
    if (e.target.dataset.copy === "share") copy(shareUrl(r.id));
    if (e.target.dataset.copy === "owner") copy(ownerUrl(r.id, r.key), "Private link copied. Keep it safe!");
    if (e.target.hasAttribute("data-share")) shareTree(r.id);
    if (e.target.hasAttribute("data-done")) el.remove();
  });
}
async function shareTree(id, name) {
  const url = shareUrl(id), text = `🎄 Leave me a gift under ${name || "my tree"}! It stays wrapped until Christmas.`;
  if (navigator.share) { try { await navigator.share({ title: "My Gift Tree", text, url }); return; } catch { /* closed */ } }
  const { el } = modal(`<h2>📤 Share your tree</h2><div class="form">
    <span class="linkbox"><input readonly value="${esc(url)}"><button class="btn" data-copy>Copy</button></span>
    <div class="actions"><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}">WhatsApp</a>
    <a class="btn ghost" href="mailto:?subject=${encodeURIComponent("Leave me a gift 🎄")}&body=${encodeURIComponent(text + "\n\n" + url)}">Email</a></div></div>`, { narrow: true });
  el.querySelector("[data-copy]").onclick = () => copy(url);
}

/* ======================================================================
   2) A tree: visitors leave gifts, the owner manages it and unwraps on Christmas
   ====================================================================== */
let state = null, timer = null;

async function treeView(id, { fresh } = {}) {
  const hashKey = new URLSearchParams(location.hash.slice(1)).get("k");
  if (hashKey) { saveKey(id, hashKey, keys()[id]?.name); history.replaceState(null, "", location.pathname + location.search); }
  const key = keys()[id]?.key;
  let data;
  try { data = await api(`/tree?t=${encodeURIComponent(id)}`, { key }); }
  catch (e) {
    app.innerHTML = `<section class="gt-head"><div><h1>🌲 Tree not found</h1><p>${esc(e.message)}</p></div></section>
      <p><a class="btn" href="/tree/">🎄 Make your own Gift Tree</a></p>`;
    return;
  }
  state = { ...data, key: data.owner ? key : null, offset: data.now - Date.now() };
  if (data.owner) saveKey(id, key, data.tree.name);
  render(fresh);
}

function render(freshId) {
  const { tree, gifts, owner, revealed } = state;
  document.title = `${tree.name} 🎄 | Gift Tree`;
  const n = gifts.length;
  app.innerHTML = `
    <section class="gt-head">
      <div><h1>${esc(tree.name)}</h1>
        <p>${owner ? "Your tree" : `by ${esc(tree.ownerName)}`} · <b id="count">${n}</b> gift${n === 1 ? "" : "s"} under the tree</p></div>
      <span class="pill${revealed ? " open" : ""}" id="clock">${revealed ? "🎁 Gifts are open!" : "⏳ Opens in …"}</span>
    </section>
    <div class="gt-grid">
      <div class="scene" id="scene"></div>
      <div class="card" id="side"></div>
    </div>`;
  const scene = $("#scene");
  paintScene(scene, tree.look, gifts, tree.id);
  // Santa sneaks in with gifts the viewer hasn't seen yet: the one a visitor just sent, or, for the
  // owner, everything that arrived since their last visit.
  let fresh = freshId ? [freshId] : [];
  if (owner) {
    const seenAll = JSON.parse(localStorage.getItem(SEEN) || "{}"), seen = new Set(seenAll[tree.id] || []);
    fresh = gifts.filter((g) => !seen.has(g.id)).map((g) => g.id).slice(-4);
    seenAll[tree.id] = gifts.map((g) => g.id); localStorage.setItem(SEEN, JSON.stringify(seenAll));
  }
  if (fresh.length && !render.played?.has(fresh.join())) { (render.played ||= new Set()).add(fresh.join()); sneakySanta(scene, fresh); }
  scene.addEventListener("click", (e) => { const g = e.target.closest(".gift-slot"); if (g) tapGift(g.dataset.id); });
  scene.addEventListener("keydown", (e) => { const g = e.target.closest(".gift-slot"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tapGift(g.dataset.id); } });
  owner ? ownerSide() : visitorSide();
  tick(); clearInterval(timer); timer = setInterval(tick, 30000);
}
function tick() {
  const left = state.tree.revealAt - (Date.now() + state.offset);
  const el = $("#clock");
  if (!el) return;
  if (left <= 0 && !state.revealed) { treeView(state.tree.id); return; }
  if (!state.revealed) el.textContent = "⏳ Opens in " + countdown(left);
}

function visitorSide() {
  const { tree } = state;
  if (state.closed) {
    $("#side").innerHTML = `
      <h2 style="margin-top:0">Gift Tree 2026 is closed 🎄</h2>
      <p>${esc(tree.ownerName)}'s tree isn't taking new gifts any more. Thanks for stopping by, and see you next Christmas!</p>
      <p class="muted-note">Is this your tree? Open it with your private link to read your gifts before 31 January.</p>`;
    return;
  }
  $("#side").innerHTML = `
    <h2 style="margin-top:0">Leave ${esc(tree.ownerName)} a gift 🎁</h2>
    <p>Wrap it your way and write a note. ${state.revealed ? `It goes straight under the tree for ${esc(tree.ownerName)} to open.` : `It stays wrapped under the tree until Christmas Day, and only ${esc(tree.ownerName)} can open it.`}</p>
    <div class="actions"><button class="btn" id="give">🎁 Wrap a gift</button></div>
    <hr style="border:0;border-top:2px dashed var(--line);opacity:.25;margin:22px 0">
    <p class="muted-note">Want your own tree to collect gifts?</p>
    <p><a class="btn ghost" href="/tree/">🎄 Make my Gift Tree</a></p>`;
  $("#give").onclick = giftDesigner;
}

function ownerSide() {
  const { tree, gifts, revealed, email } = state;
  const alerts = !email?.set ? "Off" : email.verified ? `On (${esc(email.address)})` : `Waiting for you to confirm (${esc(email.address)})`;
  $("#side").innerHTML = `
    <h2 style="margin-top:0">${revealed ? "Merry Christmas! 🎄" : "Your tree 🎄"}</h2>
    <p>${revealed ? (gifts.length ? "Tap a gift to unwrap it." : "No gifts this year.") : "Share the link and gifts will start piling up. You can open them on Christmas Day."}</p>
    <div class="actions">
      ${state.closed ? "" : `<button class="btn" id="share">📤 Share link</button>`}
      <button class="btn ghost" id="edit">🎨 Decorate</button>
    </div>
    <div class="form" style="margin-top:18px">
      <p class="muted-note">✉️ Gift alerts: <b>${alerts}</b> · <a href="#" id="alerts">${email?.set ? "change" : "turn on"}</a></p>
      <p class="muted-note">🔑 <a href="#" id="mykey">Copy my private link</a> (to open gifts on another device)</p>
    </div>
    ${gifts.length ? `<h3 class="label" style="margin-top:22px">Gifts</h3><ul class="gift-list">${gifts.slice().reverse().map((g) => `
      <li><span class="dot" style="background:${PAPER[g.wrap.paper]}"></span><span>${g.from ? esc(g.from) : "🤫 Secret Santa"}${revealed && g.opened ? " · opened" : ""}</span>
      ${revealed ? `<button class="btn ghost" data-open="${esc(g.id)}" style="padding:6px 12px">${g.opened ? "Read" : "Unwrap"}</button>` : ""}</li>`).join("")}</ul>` : ""}
    <p class="muted-note" style="margin-top:22px">🗓️ This tree, its gifts and your email are deleted automatically on ${fmtDate(tree.deleteAt)}. <a href="#" id="del">Delete it now</a> · <a href="/privacy/">Privacy</a></p>`;
  $("#share")?.addEventListener("click", () => shareTree(tree.id, tree.name));
  $("#edit").onclick = decorate;
  $("#alerts").onclick = (e) => { e.preventDefault(); alertsModal(); };
  $("#mykey").onclick = (e) => { e.preventDefault(); copy(ownerUrl(tree.id, state.key), "Private link copied. Keep it safe!"); };
  $("#del").onclick = async (e) => {
    e.preventDefault();
    if (!confirm("Delete this tree and all its gifts? This can't be undone.")) return;
    await api("/tree/delete", { body: { t: tree.id }, key: state.key });
    const k = keys(); delete k[tree.id]; localStorage.setItem(KEYS, JSON.stringify(k));
    location.href = "/tree/";
  };
  $("#side").querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => unwrap(b.dataset.open)));
}

function tapGift(id) {
  const g = state.gifts.find((x) => x.id === id);
  if (!g) return;
  const from = g.from ? `from ${g.from}` : "from a Secret Santa";
  if (state.owner && state.revealed) return unwrap(id);
  if (state.owner) return toast(`🎁 A gift ${from}. No peeking until Christmas!`);
  toast(`🎁 A gift ${from}`);
}

/* ---- visitor: design and send a gift ---- */
function giftDesigner() {
  const wrap = { ...DEFAULT_WRAP, paper: WRAP_OPTIONS.paper[Math.floor(Math.random() * 8)] };
  const { el, close } = modal(`
    <h2>🎁 Wrap a gift for ${esc(state.tree.ownerName)}</h2>
    <div class="designer">
      <div class="preview" id="gp"></div>
      <div id="wp"></div>
    </div>
    <form class="form" id="gf" style="margin-top:18px">
      <label class="field">Your note <small id="cnt">0 / 600</small><textarea name="message" maxlength="600" required placeholder="Merry Christmas! …"></textarea></label>
      <label class="field">From<input name="from" maxlength="40" autocomplete="given-name" placeholder="Your name"></label>
      <label class="check"><input type="checkbox" name="anon"> Send as a Secret Santa (hide my name)</label>
      <p class="err" id="gerr"></p>
      <div class="actions"><button class="btn" type="submit">🎄 Put it under the tree</button></div>
      <p class="muted-note">Only ${esc(state.tree.ownerName)} can read your note, from Christmas Day. Your name and note are stored only for this and deleted automatically on ${fmtDate(state.tree.deleteAt)}. Please don't put phone numbers, addresses or other private details in it. <a href="/privacy/" target="_blank">Privacy</a></p>
    </form>`);
  const paint = () => { $("#gp", el).innerHTML = `<svg viewBox="-45 -80 90 90">${giftSVG(wrap, 0, 0, 1, "preview")}</svg>`; };
  $("#wp", el).append(wrapPicker(wrap, paint));
  paint();
  const form = $("#gf", el), ta = form.message, from = form.from;
  ta.oninput = () => ($("#cnt", el).textContent = `${ta.value.length} / 600`);
  form.anon.onchange = () => { from.disabled = form.anon.checked; from.required = !form.anon.checked; };
  from.required = true;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; $("#gerr", el).textContent = "";
    try {
      const r = await api("/gift", { body: { t: state.tree.id, from: from.value, anonymous: form.anon.checked, message: ta.value, wrap } });
      close();
      await treeView(state.tree.id, { fresh: r.id });
      const msg = state.revealed ? "🎁 Your gift is under the tree!" : "🎁 Your gift is under the tree! It opens on Christmas Day.";
      setTimeout(() => toast(msg, 4500), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 5600);
    } catch (err) { $("#gerr", el).textContent = err.message; btn.disabled = false; }
  };
}

/* ---- owner: decorate, alerts ---- */
function decorate() {
  const look = { ...state.tree.look };
  const { el, close } = modal(`
    <h2>🎨 Decorate your tree</h2>
    <div class="form">
      <label class="field">Tree name<input id="tn" maxlength="40" value="${esc(state.tree.name)}"></label>
      <div id="dp"></div>
      <p class="err" id="derr"></p>
      <div class="actions"><button class="btn" id="save">Save</button><button class="btn ghost" id="cancel">Cancel</button></div>
    </div>`);
  const scene = $("#scene");
  $("#dp", el).append(lookPicker(look, () => paintScene(scene, look, state.gifts, state.tree.id)));
  const undo = () => paintScene(scene, state.tree.look, state.gifts, state.tree.id);
  $("#cancel", el).onclick = () => { undo(); close(); };
  el.addEventListener("click", (e) => { if (e.target === el || e.target.closest(".x")) undo(); });
  $("#save", el).onclick = async () => {
    try {
      const r = await api("/tree/update", { body: { t: state.tree.id, look, name: $("#tn", el).value }, key: state.key });
      state.tree.look = r.look; state.tree.name = r.name;
      saveKey(state.tree.id, state.key, r.name);
      close(); render(); toast("✨ Saved!");
    } catch (err) { $("#derr", el).textContent = err.message; }
  };
}
function alertsModal() {
  const e = state.email || {};
  const { el, close } = modal(`
    <h2>✉️ Gift alerts</h2>
    <form class="form" id="af">
      <p>Get an email from <b>no-reply@aarnavk.co.in</b> when someone leaves you a gift (at most one every 20 minutes).</p>
      ${e.set ? `<p class="muted-note">Now: ${esc(e.address)} ${e.verified ? "✅ confirmed" : "⏳ not confirmed yet: check your inbox"}</p>` : ""}
      <label class="field">Email<input name="email" type="email" maxlength="120" autocomplete="email" placeholder="you@example.com" required></label>
      <label class="check consent" hidden><input type="checkbox" name="consent"> <span>Yes, email me gift alerts. I'm 18 or older, or a parent or guardian has said it's OK. <a href="/privacy/" target="_blank">Privacy</a></span></label>
      <p class="err" id="aerr"></p>
      <div class="actions"><button class="btn" type="submit">${e.set ? "Change email" : "Turn on alerts"}</button>${e.set ? `<button class="btn ghost" type="button" id="off">Turn off</button>` : ""}</div>
    </form>`, { narrow: true });
  const form = $("#af", el);
  consentToggle(form);
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    try { await api("/tree/email", { body: { t: state.tree.id, email: form.email.value, consent: form.consent.checked }, key: state.key }); close(); toast("📬 Check your inbox to confirm."); treeView(state.tree.id); }
    catch (err) { $("#aerr", el).textContent = err.message; }
  };
  $("#off", el)?.addEventListener("click", async () => { await api("/tree/email", { body: { t: state.tree.id, email: "" }, key: state.key }); close(); toast("Gift alerts are off."); treeView(state.tree.id); });
}

/* ---- owner on Christmas: unwrap ---- */
function unwrap(id) {
  const g = state.gifts.find((x) => x.id === id);
  if (!g) return;
  const { el } = modal(`
    <div class="unwrap">
      <h2 style="padding:0">${g.opened ? "🎁 A gift" : "Tap to unwrap!"}</h2>
      <div class="stage" id="stage" role="button" tabindex="0" aria-label="Unwrap the gift"><svg viewBox="-60 -110 120 125">${giftSVG(g.wrap, 0, 0, 1.6, "big-" + g.id)}</svg></div>
      <div id="note" hidden></div>
    </div>`, { narrow: true });
  const stage = $("#stage", el);
  const open = async () => {
    if (stage.classList.contains("open")) return;
    stage.classList.add("open");
    if (!g.opened) confetti();
    setTimeout(() => {
      stage.hidden = true;
      $("h2", el).textContent = g.from ? `From ${g.from} 💌` : "From a Secret Santa 🤫";
      const note = $("#note", el);
      note.hidden = false;
      note.innerHTML = `<div class="letter"></div><p class="center" style="margin-top:14px"><a href="#" id="rm" class="muted-note">Remove this gift</a></p>`;
      $(".letter", note).textContent = g.message || "";
      if (g.from) $(".letter", note).insertAdjacentHTML("beforeend", `<span class="from">— ${esc(g.from)}</span>`);
      $("#rm", note).onclick = async (e) => {
        e.preventDefault();
        if (!confirm("Remove this gift from your tree?")) return;
        await api("/gift/delete", { body: { t: state.tree.id, g: id }, key: state.key });
        el.remove(); treeView(state.tree.id);
      };
    }, 750);
    if (!g.opened) { g.opened = true; api("/gift/open", { body: { t: state.tree.id, g: id }, key: state.key }).then(() => ownerSide()).catch(() => {}); }
  };
  stage.onclick = open;
  stage.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && open();
  if (g.opened) open();
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cols = ["#ffd75e", "#e0464a", "#2fa463", "#4f8cf0", "#ff8fc0", "#fff"];
  for (let i = 0; i < 80; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.cssText = `left:${Math.random() * 100}vw;background:${cols[i % cols.length]};animation-delay:${Math.random() * .6}s;animation-duration:${2 + Math.random() * 1.6}s`;
    document.body.append(c);
    setTimeout(() => c.remove(), 4500);
  }
}

/* ---------------- start ---------------- */
if (params.get("confirmed") === "ok") toast("✅ Gift alerts are on! We'll email you when a gift arrives.", 5000);
if (params.get("confirmed") === "bad") toast("That confirmation link didn't work. Try turning alerts on again.", 5000);
if (params.has("confirmed")) { params.delete("confirmed"); history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash); }
if (treeId && params.get("unsubscribe")) {
  const sig = params.get("unsubscribe");
  params.delete("unsubscribe"); history.replaceState(null, "", location.pathname + "?" + params);
  setTimeout(() => {
    const { el, close } = modal(`<h2>✉️ Turn off gift alerts?</h2><p>You won't get any more emails about this tree. The tree and its gifts stay as they are.</p>
      <p class="err" id="uerr"></p><div class="actions"><button class="btn" id="uoff">Turn off emails</button><button class="btn ghost" id="ukeep">Keep them</button></div>`, { narrow: true });
    $("#ukeep", el).onclick = close;
    $("#uoff", el).onclick = async () => {
      try { await api("/unsubscribe", { body: { t: treeId, s: sig } }); close(); toast("✅ Done. You won't get any more emails about this tree.", 5000); if (state?.owner) treeView(treeId); }
      catch (e) { $("#uerr", el).textContent = e.message; }
    };
  }, 400);
}
treeId ? treeView(treeId) : createView();
