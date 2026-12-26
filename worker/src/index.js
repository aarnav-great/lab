// Aarnav's Lab API: gift trees.
// Anyone can make a tree, share its link and friends leave wrapped gifts (a note) under it.
// Gifts are revealed to the tree's owner only, from 25 December 00:00 in the owner's time zone.
// The server never sends a gift's message before then, so peeking in the browser doesn't work.

const LIMITS = {
  keepAfterXmasMs: 37 * 86400000, // 25 Dec + 37 days = 31 Jan
  name: 40, sender: 40, message: 600, email: 120,
  treesPerIpPerDay: 6, giftsPerIpPerHour: 25, giftsPerTree: 300, confirmsPerTreePerDay: 3,
  notifyEveryMs: 20 * 60 * 1000, // at most one "a gift arrived" email per tree per 20 minutes
};

// Every customisable option, and its allowed values. Anything else is replaced by the default.
const LOOK = {
  tree: ["fir", "snowy", "pink", "gold", "midnight", "mint"],
  topper: ["star", "coin", "snowflake", "bow", "heart", "none"],
  lights: ["warm", "rainbow", "icy", "candy", "off"],
  ornaments: ["baubles", "coins", "candy", "stars", "mixed", "none"],
  garland: ["gold", "silver", "red", "none"],
  scene: ["night", "cozy", "aurora", "dawn", "mountain"],
  snow: ["on", "off"],
  pot: ["red", "wood", "white", "gold", "blue"],
};
const WRAP = {
  paper: ["red", "green", "gold", "blue", "pink", "purple", "white", "teal"],
  pattern: ["plain", "stripes", "dots", "stars", "checks"],
  ribbon: ["gold", "red", "white", "green", "silver", "pink"],
  shape: ["cube", "tall", "wide", "round", "tiny"],
  sticker: ["", "🎄", "⭐", "❄️", "🎅", "🦌", "☃️", "🍪", "💛", "🔔"],
};

import { DurableObject } from "cloudflare:workers";
import SCHEMA from "../migrations/0001_init.sql";

// Every request is handled inside one Durable Object that keeps the trees and gifts in its own SQLite
// storage (built into Workers, so no separate D1 database is needed). One object is plenty for this lab.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const store = env.STORE.get(env.STORE.idFromName("gift-tree"));
    if (url.pathname.startsWith("/api/")) {
      if (req.method === "OPTIONS") return cors(new Response(null, { status: 204 }));
      return store.fetch(req);
    }
    return treePage(req, url, store);
  },
};

// Link previews (WhatsApp, iMessage, Telegram...): a shared tree link gets its owner's name in the
// preview title. The page itself still comes from GitHub Pages; only the <title> and og: tags change.
async function treePage(req, url, store) {
  const res = await fetch(req);
  const id = url.searchParams.get("t");
  const isPage = /^\/tree\/(index\.html)?$/.test(url.pathname);
  if (!id || !isPage || req.method !== "GET" || !(res.headers.get("Content-Type") || "").includes("text/html")) return res;
  let data;
  try {
    const r = await store.fetch(new Request(`${url.origin}/api/tree?t=${encodeURIComponent(id)}`));
    if (!r.ok) return res;
    data = await r.json();
  } catch { return res; }
  const { tree, gifts, revealed } = data;
  const n = gifts.length;
  const title = revealed ? `🎄 Merry Christmas from ${tree.ownerName}'s Gift Tree!` : `🎁 Leave ${tree.ownerName} a gift under ${tree.name}!`;
  const desc = revealed
    ? `${n} gift${n === 1 ? "" : "s"} under the tree. Make your own Gift Tree for next Christmas.`
    : `${n ? `${n} gift${n === 1 ? "" : "s"} under the tree so far. ` : ""}Wrap one your way and write a secret note. It stays wrapped until Christmas Day.`;
  const pageUrl = `${url.origin}/tree/?t=${encodeURIComponent(tree.id)}`;
  const set = (v) => ({ element(el) { el.setAttribute("content", v); } });
  const out = new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(`${tree.name} 🎄 | Gift Tree`); } })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:url"]', set(pageUrl))
    .transform(res);
  const h = new Headers(out.headers);
  h.set("Cache-Control", "public, max-age=60");
  return new Response(out.body, { status: out.status, headers: h });
}

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      const exists = sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'trees'").toArray().length;
      if (!exists) for (const stmt of SCHEMA.replace(/--[^\n]*/g, "").split(";")) if (stmt.trim()) sql.exec(stmt);
    });
    this.db = d1Shim(ctx.storage);
  }
  // Data is kept only as long as it's needed: every few hours, trees whose Christmas has passed by
  // more than KEEP_AFTER_XMAS (until 31 January) are deleted together with their gifts and emails.
  async alarm() {
    this.purge();
    await this.ctx.storage.setAlarm(Date.now() + 6 * 3600000);
  }
  purge() {
    const cutoff = Date.now() - LIMITS.keepAfterXmasMs;
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM gifts WHERE tree_id IN (SELECT id FROM trees WHERE reveal_at < ?)", cutoff);
    sql.exec("DELETE FROM trees WHERE reveal_at < ?", cutoff);
  }
  async fetch(req) {
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 60000);
    return api.fetch(req, { ...this.env, DB: this.db }, { waitUntil: (p) => this.ctx.waitUntil(p) });
  }
}

// The small part of the D1 API that this file uses, on top of Durable Object SQLite.
function d1Shim(storage) {
  const sql = storage.sql;
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    first: async (col) => { const r = sql.exec(q, ...args).toArray()[0]; return r ? (col ? r[col] : r) : null; },
    all: async () => ({ results: sql.exec(q, ...args).toArray() }),
    run: async () => { const c = sql.exec(q, ...args); c.toArray(); return { meta: { changes: c.rowsWritten } }; },
    _run: () => sql.exec(q, ...args).toArray(),
  });
  return { prepare: (q) => stmt(q), batch: async (list) => storage.transactionSync(() => list.map((s) => s._run())) };
}

const api = {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return cors(new Response(null, { status: 204 }));
    const url = new URL(req.url);
    const route = req.method + " " + url.pathname.replace(/\/+$/, "");
    try {
      switch (route) {
        case "GET /api/tree": return cors(await getTree(req, env, url));
        case "POST /api/tree": return cors(await createTree(req, env, ctx));
        case "POST /api/tree/update": return cors(await updateTree(req, env));
        case "POST /api/tree/email": return cors(await setEmail(req, env, ctx));
        case "POST /api/tree/delete": return cors(await deleteTree(req, env));
        case "POST /api/gift": return cors(await sendGift(req, env, ctx));
        case "POST /api/gift/open": return cors(await openGift(req, env));
        case "POST /api/gift/delete": return cors(await deleteGift(req, env));
        case "GET /api/confirm": return await confirmEmail(env, url);
        case "POST /api/unsubscribe": return cors(await unsubscribe(req, env));
        case "GET /api/health": return cors(json({ ok: true, now: now(env) }));
        default: return cors(json({ error: "Not found" }, 404));
      }
    } catch (e) {
      if (e instanceof HttpError) return cors(json({ error: e.message }, e.status));
      console.error(e);
      return cors(json({ error: "Something went wrong. Please try again." }, 500));
    }
  },
};

/* ---------------- trees ---------------- */

async function createTree(req, env, ctx) {
  const b = await body(req);
  if (env.CLOSED === "true") throw new HttpError(403, "Gift Tree 2026 is closed. See you next Christmas! 🎄");
  const ip = await ipHash(req, env);
  const t = now(env);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM trees WHERE ip_hash = ? AND created_at > ?")
    .bind(ip, t - 86400000).first("n");
  if (recent >= LIMITS.treesPerIpPerDay) throw new HttpError(429, "You've made a lot of trees today. Try again tomorrow.");

  const ownerName = text(b.ownerName, LIMITS.name, "Your name");
  const name = text(b.name, LIMITS.name) || `${ownerName}'s tree`;
  const tz = validTz(b.tz);
  const email = b.email ? emailOf(b.email) : null;
  if (email && b.consent !== true) throw new HttpError(400, "Please tick the box to agree to gift alert emails.");
  const id = await freshId(env);
  const key = randomId(24);
  const code = email ? randomId(16) : null;
  const revealAt = christmasIn(tz, t);
  await env.DB.prepare(`INSERT INTO trees (id, name, owner_name, owner_key_hash, email, email_verified, confirm_code, tz, reveal_at, look, created_at, ip_hash)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`)
    .bind(id, name, ownerName, await sha(key), email, code, tz, revealAt, JSON.stringify(clean(b.look, LOOK)), t, ip).run();
  if (email) ctx.waitUntil(sendConfirm(env, { id, name, ownerName, email, code, key }));
  return json({ id, key, revealAt, emailSent: !!email }, 201);
}

async function getTree(req, env, url) {
  const tree = await loadTree(env, url.searchParams.get("t"));
  const owner = await isOwner(req, tree);
  // Gifts open at midnight on 25 December wherever the owner is: when the owner opens their tree from a
  // device in another time zone (or the tree was made on a device set to the wrong one), follow it.
  const ownerTz = owner && req.headers.get("X-Owner-TZ");
  if (ownerTz && ownerTz !== tree.tz) {
    let ok = true;
    try { new Intl.DateTimeFormat("en", { timeZone: ownerTz }); } catch { ok = false; }
    if (ok && ownerTz.length <= 64) {
      tree.reveal_at = christmasIn(ownerTz, tree.reveal_at);
      tree.tz = ownerTz;
      await env.DB.prepare("UPDATE trees SET tz = ?, reveal_at = ? WHERE id = ?").bind(tree.tz, tree.reveal_at, tree.id).run();
    }
  }
  const t = now(env);
  const revealed = t >= tree.reveal_at;
  const rows = (await env.DB.prepare("SELECT * FROM gifts WHERE tree_id = ? ORDER BY created_at").bind(tree.id).all()).results;
  const gifts = rows.map((g) => {
    const out = { id: g.id, from: g.anonymous ? null : g.sender, wrap: JSON.parse(g.wrap), at: g.created_at };
    if (owner && revealed) { out.message = g.message; out.opened = !!g.opened_at; if (g.anonymous) out.from = null; }
    return out;
  });
  return json({
    tree: { id: tree.id, name: tree.name, ownerName: tree.owner_name, look: clean(JSON.parse(tree.look), LOOK), revealAt: tree.reveal_at, tz: tree.tz, deleteAt: tree.reveal_at + LIMITS.keepAfterXmasMs },
    gifts, now: t, revealed, owner, closed: env.CLOSED === "true",
    email: owner ? { set: !!tree.email, verified: !!tree.email_verified, address: tree.email ? maskEmail(tree.email) : null } : undefined,
  });
}

async function updateTree(req, env) {
  const b = await body(req);
  const tree = await ownTree(req, env, b.t);
  const look = b.look ? clean(b.look, LOOK) : JSON.parse(tree.look);
  const ownerName = b.ownerName != null ? text(b.ownerName, LIMITS.name, "Your name") : tree.owner_name;
  const name = b.name != null ? (text(b.name, LIMITS.name) || `${ownerName}'s tree`) : tree.name;
  await env.DB.prepare("UPDATE trees SET look = ?, name = ?, owner_name = ? WHERE id = ?")
    .bind(JSON.stringify(look), name, ownerName, tree.id).run();
  return json({ ok: true, look, name, ownerName });
}

async function setEmail(req, env, ctx) {
  const b = await body(req);
  const tree = await ownTree(req, env, b.t);
  if (!b.email) {
    await env.DB.prepare("UPDATE trees SET email = NULL, email_verified = 0, confirm_code = NULL WHERE id = ?").bind(tree.id).run();
    return json({ ok: true, removed: true });
  }
  const email = emailOf(b.email);
  if (b.consent !== true) throw new HttpError(400, "Please tick the box to agree to gift alert emails.");
  const code = randomId(16);
  await env.DB.prepare("UPDATE trees SET email = ?, email_verified = 0, confirm_code = ? WHERE id = ?").bind(email, code, tree.id).run();
  ctx.waitUntil(sendConfirm(env, { id: tree.id, name: tree.name, ownerName: tree.owner_name, email, code, key: null }));
  return json({ ok: true, address: maskEmail(email) });
}

async function deleteTree(req, env) {
  const b = await body(req);
  const tree = await ownTree(req, env, b.t);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM gifts WHERE tree_id = ?").bind(tree.id),
    env.DB.prepare("DELETE FROM trees WHERE id = ?").bind(tree.id),
  ]);
  return json({ ok: true });
}

async function confirmEmail(env, url) {
  const id = url.searchParams.get("t") || "";
  const code = url.searchParams.get("c") || "";
  const tree = await env.DB.prepare("SELECT * FROM trees WHERE id = ?").bind(id).first();
  let status = "bad";
  if (tree && tree.confirm_code && code && tree.confirm_code === code) {
    await env.DB.prepare("UPDATE trees SET email_verified = 1, confirm_code = NULL WHERE id = ?").bind(id).run();
    status = "ok";
  } else if (tree && tree.email_verified) status = "ok";
  return Response.redirect(`${env.SITE}/tree/?t=${encodeURIComponent(id)}&confirmed=${status}`, 302);
}

// One-click "turn off these alerts" from any email, without the owner key. The link carries a signature
// of the tree id; the page asks once more before posting here, so link scanners can't turn alerts off.
async function unsubSig(env, id) { return (await sha(`${env.SALT || "lab"}:unsubscribe:${id}`)).slice(0, 24); }
async function unsubscribe(req, env) {
  const b = await body(req);
  const id = String(b.t || "");
  if (!b.s || b.s !== (await unsubSig(env, id))) throw new HttpError(403, "That link didn't work.");
  await env.DB.prepare("UPDATE trees SET email = NULL, email_verified = 0, confirm_code = NULL WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

/* ---------------- gifts ---------------- */

async function sendGift(req, env, ctx) {
  const b = await body(req);
  if (env.CLOSED === "true") throw new HttpError(403, "Gift Tree 2026 is closed. See you next Christmas! 🎄");
  const tree = await loadTree(env, b.t);
  const ip = await ipHash(req, env);
  const t = now(env);
  const [mine, total] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM gifts WHERE ip_hash = ? AND created_at > ?").bind(ip, t - 3600000).first("n"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM gifts WHERE tree_id = ?").bind(tree.id).first("n"),
  ]);
  if (mine >= LIMITS.giftsPerIpPerHour) throw new HttpError(429, "That's a lot of gifts! Take a break and try again in an hour.");
  if (total >= LIMITS.giftsPerTree) throw new HttpError(409, "This tree is full of gifts already!");

  const anonymous = !!b.anonymous;
  const sender = text(b.from, LIMITS.sender, anonymous ? null : "Your name") || "Secret Santa";
  const message = text(b.message, LIMITS.message, "Your message", true);
  const wrap = clean(b.wrap, WRAP);
  const id = randomId(10);
  await env.DB.prepare("INSERT INTO gifts (id, tree_id, sender, anonymous, message, wrap, created_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, tree.id, sender, anonymous ? 1 : 0, message, JSON.stringify(wrap), t, ip).run();

  // Let the owner know (verified email only, and not more than once every 20 minutes).
  if (tree.email && tree.email_verified && t - tree.last_notified_at > LIMITS.notifyEveryMs) {
    const claimed = await env.DB.prepare("UPDATE trees SET last_notified_at = ? WHERE id = ? AND last_notified_at = ?")
      .bind(t, tree.id, tree.last_notified_at).run();
    if (claimed.meta.changes) ctx.waitUntil(sendGiftAlert(env, tree, { from: anonymous ? null : sender, count: total + 1, wrap }));
  }
  return json({ ok: true, id, wrap, revealAt: tree.reveal_at }, 201);
}

async function openGift(req, env) {
  const b = await body(req);
  const tree = await ownTree(req, env, b.t);
  if (now(env) < tree.reveal_at) throw new HttpError(403, "No peeking! Gifts open on Christmas Day.");
  await env.DB.prepare("UPDATE gifts SET opened_at = COALESCE(opened_at, ?) WHERE id = ? AND tree_id = ?").bind(now(env), String(b.g || ""), tree.id).run();
  return json({ ok: true });
}

async function deleteGift(req, env) {
  const b = await body(req);
  const tree = await ownTree(req, env, b.t);
  await env.DB.prepare("DELETE FROM gifts WHERE id = ? AND tree_id = ?").bind(String(b.g || ""), tree.id).run();
  return json({ ok: true });
}

/* ---------------- email (through the Gmail Apps Script mailer) ---------------- */

async function mail(env, { to, subject, html, text }) {
  if (!env.MAILER_URL || !env.MAILER_SECRET) { console.log("mailer not configured; would send:", subject, "to", maskEmail(to)); return false; }
  const r = await fetch(env.MAILER_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: env.MAILER_SECRET, to, subject, html, text, fromName: env.FROM_NAME }),
    redirect: "follow",
  });
  const out = await r.text();
  if (!r.ok || !/"ok"\s*:\s*true/.test(out)) { console.error("mailer failed", r.status, out.slice(0, 300)); return false; }
  return true;
}

function ownerLink(env, id, key) { return `${env.SITE}/tree/?t=${id}${key ? "#k=" + key : ""}`; }

async function sendConfirm(env, { id, name, ownerName, email, code, key }) {
  const f = await footer(env, id, "You're getting this because someone entered this address for gift alerts on Gift Tree (lab.aarnavk.co.in).");
  const confirm = `${env.SITE}/api/confirm?t=${id}&c=${code}`;
  const share = `${env.SITE}/tree/?t=${id}`;
  const keyPart = key ? `
      <p style="margin:18px 0 6px"><b>Your private owner link</b> (keep it secret, it's how you open your gifts):</p>
      <p style="margin:0"><a href="${ownerLink(env, id, key)}">${esc(ownerLink(env, id, key))}</a></p>` : "";
  await mail(env, {
    to: email,
    subject: `🎄 Confirm gift alerts for ${name}`,
    html: emailShell(`
      <h1 style="margin:0 0 10px;font-size:24px">Hi ${esc(ownerName)}, your tree is up! 🎄</h1>
      <p>Tap the button to get an email whenever someone leaves a gift under <b>${esc(name)}</b>.</p>
      <p style="margin:22px 0"><a href="${confirm}" style="background:#ffd75e;color:#16181d;border:2px solid #16181d;border-radius:12px;padding:12px 20px;font-weight:700;text-decoration:none;display:inline-block">Yes, send me gift alerts</a></p>
      <p style="margin:18px 0 6px"><b>Share this link with friends</b> so they can leave gifts:</p>
      <p style="margin:0"><a href="${share}">${esc(share)}</a></p>${keyPart}
      <p style="color:#666;font-size:13px;margin-top:24px">Gifts stay wrapped until Christmas Day. Didn't make a tree? Ignore this email and you won't hear from us again.</p>`, f.html),
    text: `Hi ${ownerName}, your tree "${name}" is up!\n\nConfirm gift alerts: ${confirm}\n\nShare with friends: ${share}\n${key ? `\nYour private owner link (keep it secret): ${ownerLink(env, id, key)}\n` : ""}\nGifts stay wrapped until Christmas Day. Didn't make a tree? Ignore this email.` + f.text,
  });
}

async function sendGiftAlert(env, tree, { from, count }) {
  const f = await footer(env, tree.id, "You're getting this because you turned on gift alerts for your Gift Tree on lab.aarnavk.co.in.");
  const link = `${env.SITE}/tree/?t=${tree.id}`;
  const who = from ? esc(from) : "A Secret Santa";
  await mail(env, {
    to: tree.email,
    subject: `🎁 ${from ? from : "A Secret Santa"} left a gift under ${tree.name}`,
    html: emailShell(`
      <h1 style="margin:0 0 10px;font-size:24px">A gift just landed under your tree! 🎁</h1>
      <p><b>${who}</b> left you a gift. You now have <b>${count}</b> gift${count === 1 ? "" : "s"} waiting.</p>
      <p>They stay wrapped until <b>Christmas Day</b>. No peeking!</p>
      <p style="margin:22px 0"><a href="${link}" style="background:#bdeed3;color:#16181d;border:2px solid #16181d;border-radius:12px;padding:12px 20px;font-weight:700;text-decoration:none;display:inline-block">See your tree</a></p>
      <p style="color:#666;font-size:13px">To open the gifts, use the private owner link you saved when you made the tree.</p>`, f.html),
    text: `${from || "A Secret Santa"} left you a gift under ${tree.name}. You now have ${count} gift(s) waiting. They open on Christmas Day.\n\nSee your tree: ${link}` + f.text,
  });
}

async function footer(env, id, why) {
  const off = `${env.SITE}/tree/?t=${id}&unsubscribe=${await unsubSig(env, id)}`;
  return {
    off,
    html: `<p style="color:#666;font-size:12px;line-height:1.5;margin:0">${why}<br>
      <a href="${off}" style="color:#666">Turn off these emails</a> · <a href="${env.SITE}/privacy/" style="color:#666">Privacy</a> ·
      Your tree, its gifts and this email address are deleted automatically on 31 January.</p>`,
    text: `\n\n--\n${why.replace(/<[^>]+>/g, "")}\nTurn off these emails: ${off}\nPrivacy: ${env.SITE}/privacy/\nYour tree, its gifts and this email address are deleted automatically on 31 January.`,
  };
}

function emailShell(inner, foot = "") {
  return `<!doctype html><html><body style="margin:0;background:#f6f3ec;font-family:Arial,Helvetica,sans-serif;color:#16181d">
  <div style="max-width:520px;margin:0 auto;padding:28px 18px">
    <div style="background:#fff;border:2px solid #16181d;border-radius:16px;box-shadow:4px 4px 0 #16181d;padding:26px 24px;line-height:1.5">${inner}</div>
    ${foot ? `<div style="margin-top:16px;padding:0 6px">${foot}</div>` : ""}
    <p style="text-align:center;color:#888;font-size:12px;margin-top:18px">Sent by <a href="https://lab.aarnavk.co.in/" style="color:#888">Aarnav's Lab</a> · this address doesn't read replies</p>
  </div></body></html>`;
}

/* ---------------- helpers ---------------- */

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function cors(res) {
  const h = new Headers(res.headers);
  h.set("Access-Control-Allow-Origin", "*");
  h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  h.set("Access-Control-Allow-Headers", "Content-Type, X-Owner-Key, X-Owner-TZ");
  return new Response(res.body, { status: res.status, headers: h });
}
async function body(req) {
  if (+(req.headers.get("Content-Length") || 0) > 20000) throw new HttpError(413, "That's too long.");
  try { return await req.json(); } catch { throw new HttpError(400, "Bad request."); }
}
function now(env) { return env.DEV_NOW ? Date.parse(env.DEV_NOW) : Date.now(); }

function text(v, max, label, multiline) {
  let s = String(v ?? "").replace(/\r/g, "");
  s = multiline ? s.replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  s = s.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim();
  if (!s && label) throw new HttpError(400, `${label} is needed.`);
  if (s.length > max) throw new HttpError(400, `${label || "Text"} is too long (max ${max} characters).`);
  return s;
}
function emailOf(v) {
  const e = String(v).trim().toLowerCase();
  if (e.length > LIMITS.email || !/^[^\s@"<>]+@[^\s@"<>]+\.[a-z]{2,}$/.test(e)) throw new HttpError(400, "That email doesn't look right.");
  return e;
}
function maskEmail(e) { const [u, d] = String(e).split("@"); return (u.length <= 2 ? u[0] + "*" : u.slice(0, 2) + "***") + "@" + d; }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function clean(input, spec) {
  const out = {};
  for (const [k, allowed] of Object.entries(spec)) out[k] = input && allowed.includes(input[k]) ? input[k] : allowed[0];
  return out;
}
function validTz(tz) {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "Asia/Kolkata"; }
}
// 25 December, 00:00 in the given time zone, for the year it is now in that zone.
function christmasIn(tz, at) {
  const parts = (ms) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(ms)).filter((p) => p.type !== "literal").map((p) => [p.type, +p.value]));
  const year = parts(at).year;
  const target = Date.UTC(year, 11, 25);
  let guess = target;
  for (let i = 0; i < 2; i++) { // adjust by the zone's offset at that moment
    const p = parts(guess);
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    guess += target - shown;
  }
  return guess;
}

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes (l, o, 0, 1)
function randomId(n) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => ALPHABET[b % 32]).join("");
}
async function freshId(env) {
  for (let i = 0; i < 5; i++) {
    const id = randomId(7);
    if (!(await env.DB.prepare("SELECT 1 FROM trees WHERE id = ?").bind(id).first())) return id;
  }
  throw new HttpError(500, "Please try again.");
}
async function sha(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function ipHash(req, env) { return (await sha((env.SALT || "lab") + (req.headers.get("CF-Connecting-IP") || "local"))).slice(0, 24); }

async function loadTree(env, id) {
  const tree = id && (await env.DB.prepare("SELECT * FROM trees WHERE id = ?").bind(String(id)).first());
  if (!tree) throw new HttpError(404, "This tree doesn't exist (or its owner took it down).");
  return tree;
}
async function isOwner(req, tree) {
  const key = req.headers.get("X-Owner-Key");
  if (!key) return false;
  const h = await sha(key);
  return h.length === tree.owner_key_hash.length && crypto.subtle.timingSafeEqual
    ? crypto.subtle.timingSafeEqual(new TextEncoder().encode(h), new TextEncoder().encode(tree.owner_key_hash))
    : h === tree.owner_key_hash;
}
async function ownTree(req, env, id) {
  const tree = await loadTree(env, id);
  if (!(await isOwner(req, tree))) throw new HttpError(403, "Only the tree's owner can do that.");
  return tree;
}
