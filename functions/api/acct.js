// Online accounts for Twelve Tenses: nickname + PIN, no email.
// Uses the same Cloudflare D1 database as live games (bound as "DB"); tables are created automatically.
//
// Students (POST /api/acct):
//   {a:"check", name}                       -> {free, suggest}
//   {a:"signup", name, pin, data, cls?}     -> {tok, name, ver, cls, clsName}
//   {a:"login", name, pin}                  -> {tok, name, data, ver, cls, clsName}
//   {a:"get", tok}                          -> {name, data, ver, cls, clsName}
//   {a:"save", tok, data, ver, force?}      -> {ver} or {conflict:true, data, ver}
//   {a:"pin", tok, old, pin}                -> {ok}   (signs out other devices)
//   {a:"join", tok, cls}                    -> {cls, clsName}   (cls "" = leave the class)
//   {a:"logout", tok}                       -> {ok}
//   {a:"delete", tok, pin}                  -> {ok}   (deletes the online account)
// Teachers (class codes, no email):
//   {a:"cnew", name, pass}                  -> {code, key, name}
//   {a:"copen", code, pass}                 -> {code, key, name}
//   {a:"clist", code, key}                  -> {name, students:[...]}
//   {a:"creset", code, key, who, pin}       -> {ok}   (new PIN for a student in the class)
//   {a:"cremove", code, key, who}           -> {ok}
//
// PINs and class passwords are stored only as salted PBKDF2 hashes.
// After 5 wrong tries an account (or class) is locked for 10 minutes.

const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
const MAX_FAILS = 5, LOCK_FOR = 10 * MIN;
const KEEP_INACTIVE = 365 * DAY;          // online accounts unused for a year are deleted
const MAX_DATA = 200000;                  // characters of saved progress per account
const ITER = 2000;

const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
});
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randCode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => CODE_CHARS[b % CODE_CHARS.length]).join("");

async function pbkdf2(secret, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: ITER }, key, 256);
  return hex(bits);
}
const sha = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const same = (a, b) => { if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// Names: 2–20 letters, numbers, spaces, - _ . (any alphabet). The handle is the name in lower case.
const cleanName = s => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 20);
const nameOk = s => s.length >= 2 && /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(s);
const handle = s => cleanName(s).toLowerCase();
const pinOk = p => /^(\d{4}|\d{6})$/.test(String(p || ""));
const cleanCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

let tablesReady = false;
async function ensureTables(db) {
  if (tablesReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS acct(h TEXT PRIMARY KEY, name TEXT, salt TEXT, ph TEXT, data TEXT, ver INTEGER DEFAULT 1, cls TEXT, fails INTEGER DEFAULT 0, lock INTEGER DEFAULT 0, created INTEGER, seen INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS acct_tok(t TEXT PRIMARY KEY, h TEXT, created INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS cls(code TEXT PRIMARY KEY, name TEXT, salt TEXT, ph TEXT, fails INTEGER DEFAULT 0, lock INTEGER DEFAULT 0, created INTEGER, seen INTEGER)"),
    db.prepare("CREATE INDEX IF NOT EXISTS acct_cls ON acct(cls)"),
    db.prepare("CREATE INDEX IF NOT EXISTS acct_tok_h ON acct_tok(h)"),
  ]);
  tablesReady = true;
}

// Strip things that must never be stored online (a local PIN) and limit the size.
function cleanData(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
  const o = { ...d };
  delete o.pin; delete o.on; delete o.ph;
  const s = JSON.stringify(o);
  return s.length > MAX_DATA ? null : s;
}

async function newToken(db, h, now) {
  const tok = randHex(24);
  await db.prepare("INSERT INTO acct_tok(t, h, created) VALUES(?,?,?)").bind(await sha(tok), h, now).run();
  return tok;
}
async function fromToken(db, tok) {
  if (!tok || typeof tok !== "string") return null;
  const r = await db.prepare("SELECT h FROM acct_tok WHERE t=?").bind(await sha(tok)).first();
  if (!r) return null;
  return db.prepare("SELECT * FROM acct WHERE h=?").bind(r.h).first();
}
async function className(db, code) {
  if (!code) return "";
  const c = await db.prepare("SELECT name FROM cls WHERE code=?").bind(code).first();
  return c ? c.name : "";
}
const lockedMsg = (until, now, who) => {
  const m = Math.max(1, Math.ceil((until - now) / MIN));
  return `Too many wrong tries. Please wait ${m} minute${m > 1 ? "s" : ""}${who === "student" ? ", or ask your teacher to give you a new PIN" : ""}.`;
};

// Checks a PIN/password against a row with fails/lock columns. Returns null if OK, or an error response.
async function checkSecret(db, table, keyCol, row, secret, now, who) {
  if (row.lock > now) return json({ error: lockedMsg(row.lock, now, who), locked: true }, 429);
  const good = same(await pbkdf2(String(secret || ""), row.salt), row.ph);
  if (good) {
    if (row.fails || row.lock) await db.prepare(`UPDATE ${table} SET fails=0, lock=0 WHERE ${keyCol}=?`).bind(row[keyCol]).run();
    return null;
  }
  const fails = (row.fails || 0) + 1;
  if (fails >= MAX_FAILS) {
    await db.prepare(`UPDATE ${table} SET fails=0, lock=? WHERE ${keyCol}=?`).bind(now + LOCK_FOR, row[keyCol]).run();
    return json({ error: lockedMsg(now + LOCK_FOR, now, who), locked: true }, 429);
  }
  await db.prepare(`UPDATE ${table} SET fails=? WHERE ${keyCol}=?`).bind(fails, row[keyCol]).run();
  const left = MAX_FAILS - fails;
  return json({ error: `That ${who === "student" ? "PIN" : "password"} isn't right. ${left} ${left > 1 ? "tries" : "try"} left.` }, 403);
}

async function suggestName(db, base) {
  const b = cleanName(base).replace(/[\s._-]*\d*$/, "").slice(0, 16) || "Player";
  for (let i = 0; i < 12; i++) {
    const s = `${b}${10 + Math.floor(Math.random() * (i < 6 ? 90 : 990))}`;
    if (!(await db.prepare("SELECT 1 FROM acct WHERE h=?").bind(handle(s)).first())) return s;
  }
  return "";
}

async function classAuth(db, code, key) {
  if (!code || !key) return null;
  const t = await db.prepare("SELECT h FROM acct_tok WHERE t=?").bind(await sha(String(key))).first();
  return t && t.h === "#" + code ? code : null;
}

export async function onRequest({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: "Online accounts are not switched on yet." }, 503);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const b = await request.json().catch(() => ({}));
  const now = Date.now();
  try {
    await ensureTables(db);

    if (b.a === "check") {
      const name = cleanName(b.name);
      if (!nameOk(name)) return json({ free: false, error: "Use 2–20 letters or numbers." });
      const taken = await db.prepare("SELECT 1 FROM acct WHERE h=?").bind(handle(name)).first();
      return json({ free: !taken, suggest: taken ? await suggestName(db, name) : "" });
    }

    if (b.a === "signup") {
      const name = cleanName(b.name);
      if (!nameOk(name)) return json({ error: "Your name must be 2–20 letters or numbers." }, 400);
      if (!pinOk(b.pin)) return json({ error: "The PIN must be 4 or 6 numbers." }, 400);
      const data = cleanData(b.data);
      if (data === null) return json({ error: "Too much data to save." }, 413);
      let cls = cleanCode(b.cls), clsName = "";
      if (cls) { clsName = await className(db, cls); if (!clsName) return json({ error: "There's no class with that code. Check it with your teacher, or leave it empty." }, 404); }
      // tidy up: accounts nobody has used for a year
      const old = now - KEEP_INACTIVE;
      await db.batch([
        db.prepare("DELETE FROM acct_tok WHERE h IN (SELECT h FROM acct WHERE seen < ?)").bind(old),
        db.prepare("DELETE FROM acct WHERE seen < ?").bind(old),
      ]);
      const h = handle(name), salt = randHex(16);
      const res = await db.prepare("INSERT OR IGNORE INTO acct(h, name, salt, ph, data, ver, cls, created, seen) VALUES(?,?,?,?,?,1,?,?,?)")
        .bind(h, name, salt, await pbkdf2(String(b.pin), salt), data, cls || null, now, now).run();
      if (!res.meta.changes) return json({ error: `The name "${name}" is already taken.`, taken: true, suggest: await suggestName(db, name) }, 409);
      return json({ tok: await newToken(db, h, now), name, ver: 1, cls, clsName });
    }

    if (b.a === "login") {
      const row = await db.prepare("SELECT * FROM acct WHERE h=?").bind(handle(b.name)).first();
      if (!row) return json({ error: "There's no online account with that name. Check the spelling." }, 404);
      const bad = await checkSecret(db, "acct", "h", row, b.pin, now, "student");
      if (bad) return bad;
      await db.prepare("UPDATE acct SET seen=? WHERE h=?").bind(now, row.h).run();
      return json({ tok: await newToken(db, row.h, now), name: row.name, data: JSON.parse(row.data || "{}"), ver: row.ver, cls: row.cls || "", clsName: await className(db, row.cls) });
    }

    // ----- teachers -----
    if (b.a === "cnew") {
      const name = String(b.name || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
      if (!name) return json({ error: "Give the class a name." }, 400);
      if (String(b.pass || "").length < 6) return json({ error: "The teacher password needs at least 6 characters." }, 400);
      const salt = randHex(16), ph = await pbkdf2(String(b.pass), salt);
      for (let i = 0; i < 20; i++) {
        const code = randCode(6);
        const res = await db.prepare("INSERT OR IGNORE INTO cls(code, name, salt, ph, created, seen) VALUES(?,?,?,?,?,?)").bind(code, name, salt, ph, now, now).run();
        if (res.meta.changes) {
          const key = randHex(24);
          await db.prepare("INSERT INTO acct_tok(t, h, created) VALUES(?,?,?)").bind(await sha(key), "#" + code, now).run();
          return json({ code, key, name });
        }
      }
      return json({ error: "Could not make a code, try again." }, 500);
    }
    if (b.a === "copen") {
      const code = cleanCode(b.code);
      const row = await db.prepare("SELECT * FROM cls WHERE code=?").bind(code).first();
      if (!row) return json({ error: "There's no class with that code." }, 404);
      const bad = await checkSecret(db, "cls", "code", row, b.pass, now, "teacher");
      if (bad) return bad;
      const key = randHex(24);
      await db.batch([
        db.prepare("INSERT INTO acct_tok(t, h, created) VALUES(?,?,?)").bind(await sha(key), "#" + code, now),
        db.prepare("UPDATE cls SET seen=? WHERE code=?").bind(now, code),
      ]);
      return json({ code, key, name: row.name });
    }
    if (b.a === "clist" || b.a === "creset" || b.a === "cremove") {
      const code = await classAuth(db, cleanCode(b.code), b.key);
      if (!code) return json({ error: "Please open the class again with its password.", relogin: true }, 401);
      if (b.a === "clist") {
        const c = await db.prepare("SELECT name FROM cls WHERE code=?").bind(code).first();
        const rows = (await db.prepare("SELECT name, data, seen, lock FROM acct WHERE cls=? ORDER BY name COLLATE NOCASE").bind(code).all()).results;
        const students = rows.map(r => {
          let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (e) {}
          return { name: r.name, av: d.av || "🙂", avc: d.avc || "", coins: d.coins || 0, played: d.played || 0, right: d.right || 0, cards: d.cards ? Object.keys(d.cards).length : 0, grp: d.grp || "", seen: r.seen, locked: r.lock > now };
        });
        await db.prepare("UPDATE cls SET seen=? WHERE code=?").bind(now, code).run();
        return json({ name: c ? c.name : "", students });
      }
      const row = await db.prepare("SELECT h FROM acct WHERE h=? AND cls=?").bind(handle(b.who), code).first();
      if (!row) return json({ error: "That student isn't in this class." }, 404);
      if (b.a === "creset") {
        if (!pinOk(b.pin)) return json({ error: "The new PIN must be 4 or 6 numbers." }, 400);
        const salt = randHex(16);
        await db.batch([
          db.prepare("UPDATE acct SET salt=?, ph=?, fails=0, lock=0 WHERE h=?").bind(salt, await pbkdf2(String(b.pin), salt), row.h),
          db.prepare("DELETE FROM acct_tok WHERE h=?").bind(row.h),
        ]);
        return json({ ok: true });
      }
      await db.prepare("UPDATE acct SET cls=NULL WHERE h=?").bind(row.h).run();
      return json({ ok: true });
    }

    // ----- everything else needs a signed-in student -----
    const me = await fromToken(db, b.tok);
    if (!me) return json({ error: "Please sign in again.", relogin: true }, 401);

    if (b.a === "get") {
      if (now - (me.seen || 0) > 6 * 3600 * 1000) await db.prepare("UPDATE acct SET seen=? WHERE h=?").bind(now, me.h).run();
      return json({ name: me.name, data: JSON.parse(me.data || "{}"), ver: me.ver, cls: me.cls || "", clsName: await className(db, me.cls) });
    }
    if (b.a === "save") {
      const data = cleanData(b.data);
      if (data === null) return json({ error: "Too much data to save." }, 413);
      if (!b.force && (b.ver | 0) !== me.ver) return json({ conflict: true, data: JSON.parse(me.data || "{}"), ver: me.ver });
      const ver = me.ver + 1;
      await db.prepare("UPDATE acct SET data=?, ver=?, seen=? WHERE h=?").bind(data, ver, now, me.h).run();
      return json({ ver });
    }
    if (b.a === "pin") {
      if (!pinOk(b.pin)) return json({ error: "The new PIN must be 4 or 6 numbers." }, 400);
      const bad = await checkSecret(db, "acct", "h", me, b.old, now, "student");
      if (bad) return bad;
      const salt = randHex(16), tokHash = await sha(b.tok);
      await db.batch([
        db.prepare("UPDATE acct SET salt=?, ph=? WHERE h=?").bind(salt, await pbkdf2(String(b.pin), salt), me.h),
        db.prepare("DELETE FROM acct_tok WHERE h=? AND t<>?").bind(me.h, tokHash),
      ]);
      return json({ ok: true });
    }
    if (b.a === "join") {
      const cls = cleanCode(b.cls);
      let clsName = "";
      if (cls) { clsName = await className(db, cls); if (!clsName) return json({ error: "There's no class with that code." }, 404); }
      await db.prepare("UPDATE acct SET cls=? WHERE h=?").bind(cls || null, me.h).run();
      return json({ cls, clsName });
    }
    if (b.a === "logout") {
      await db.prepare("DELETE FROM acct_tok WHERE t=?").bind(await sha(b.tok)).run();
      return json({ ok: true });
    }
    if (b.a === "delete") {
      const bad = await checkSecret(db, "acct", "h", me, b.pin, now, "student");
      if (bad) return bad;
      await db.batch([
        db.prepare("DELETE FROM acct_tok WHERE h=?").bind(me.h),
        db.prepare("DELETE FROM acct WHERE h=?").bind(me.h),
      ]);
      return json({ ok: true });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
