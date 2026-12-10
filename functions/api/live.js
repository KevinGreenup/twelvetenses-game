// Live rooms for Twelve Tenses team games (Connect Four first).
// The teacher's screen "hosts" a room and owns the game; students join with a
// 4-digit code and send moves. Everything is stored in a Cloudflare D1 database
// bound to this Pages project as "DB".
//
// GET  /api/live?code=1234            -> room state for students
// POST /api/live {a:"create", game, state}          -> {code, key}
// POST /api/live {a:"host", code, key, state?, clear?} -> {players, req, reqid}
// POST /api/live {a:"join", code, name, team}       -> {id}
// POST /api/live {a:"team", code, id, team}         -> {ok}
// POST /api/live {a:"move", code, id, col}          -> {ok} or {error}
// POST /api/live {a:"close", code, key}              -> room deleted; students go back
// Live Quiz (Kahoot-style, every player answers every question):
// POST /api/live {a:"host", code, key, qi}          -> also {answers:[{id,k,ms}]} for question qi
// POST /api/live {a:"answer", code, id, qi, k, ms}  -> {ok}  (one answer per player per question)
//
// The teacher's screen checks in every second. If it hasn't for CLOSED_AFTER,
// the game counts as closed (teacher shut the tab or lost connection).

const HOURS = 3600 * 1000;
const CLOSED_AFTER = 30 * 1000;
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
});
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join("");
const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);

async function ensureTables(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, key TEXT, game TEXT, state TEXT, ver INTEGER DEFAULT 0, req TEXT, reqid INTEGER DEFAULT 0, updated INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS players(code TEXT, id TEXT, name TEXT, team INTEGER, joined INTEGER, PRIMARY KEY(code, id))"),
    db.prepare("CREATE TABLE IF NOT EXISTS answers(code TEXT, id TEXT, qi INTEGER, k INTEGER, ms INTEGER, at INTEGER, PRIMARY KEY(code, id, qi))"),
  ]);
}

export async function onRequest({ request, env }) {
  const db = env.DB;
  if (!db) return json({ error: "Live games are not switched on yet (no database)." }, 503);
  try {
    if (request.method === "GET") {
      const code = clean(new URL(request.url).searchParams.get("code"), 6);
      const r = await db.prepare("SELECT game, state, ver, req, updated FROM rooms WHERE code=?").bind(code).first();
      if (!r) return json({ error: "No game with that PIN." }, 404);
      if (Date.now() - r.updated > CLOSED_AFTER) return json({ error: "Your teacher has closed the game." }, 410);
      return json({ game: r.game, state: JSON.parse(r.state || "{}"), ver: r.ver, waiting: !!r.req });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const b = await request.json().catch(() => ({}));
    const now = Date.now();

    if (b.a === "create") {
      await ensureTables(db);
      await db.batch([
        db.prepare("DELETE FROM rooms WHERE updated < ?").bind(now - 12 * HOURS),
        db.prepare("DELETE FROM players WHERE joined < ?").bind(now - 12 * HOURS),
        db.prepare("DELETE FROM answers WHERE at < ?").bind(now - 12 * HOURS),
      ]);
      const key = rand(24);
      const state = JSON.stringify(b.state || {}).slice(0, 20000);
      for (let i = 0; i < 20; i++) {
        const code = String(1000 + Math.floor(Math.random() * 9000));
        const res = await db.prepare("INSERT OR IGNORE INTO rooms(code, key, game, state, ver, updated) VALUES(?,?,?,?,1,?)")
          .bind(code, key, clean(b.game, 30), state, now).run();
        if (res.meta.changes) return json({ code, key });
      }
      return json({ error: "Could not make a code, try again." }, 500);
    }

    const code = clean(b.code, 6);

    if (b.a === "host") {
      const room = await db.prepare("SELECT key FROM rooms WHERE code=?").bind(code).first();
      if (!room || room.key !== b.key) return json({ error: "Not your room." }, 403);
      const ops = [];
      if (b.state) ops.push(db.prepare("UPDATE rooms SET state=?, ver=ver+1, updated=? WHERE code=?").bind(JSON.stringify(b.state).slice(0, 20000), now, code));
      else ops.push(db.prepare("UPDATE rooms SET updated=? WHERE code=? AND updated<?").bind(now, code, now - 5000));
      if (b.clear) ops.push(db.prepare("UPDATE rooms SET req=NULL WHERE code=? AND reqid=?").bind(code, b.clear | 0));
      ops.push(db.prepare("SELECT req, reqid FROM rooms WHERE code=?").bind(code));
      ops.push(db.prepare("SELECT id, name, team FROM players WHERE code=? ORDER BY joined").bind(code));
      const wantQ = Number.isInteger(b.qi) && b.qi >= 0;
      if (wantQ) ops.push(db.prepare("SELECT id, k, ms FROM answers WHERE code=? AND qi=?").bind(code, b.qi));
      const out = await db.batch(ops);
      const n = out.length - (wantQ ? 1 : 0);
      const r = out[n - 2].results[0] || {};
      const res = { players: out[n - 1].results, req: r.req ? JSON.parse(r.req) : null, reqid: r.reqid || 0 };
      if (wantQ) res.answers = out[n].results;
      return json(res);
    }

    if (b.a === "close") {
      const room = await db.prepare("SELECT key FROM rooms WHERE code=?").bind(code).first();
      if (!room || room.key !== b.key) return json({ ok: true });
      await db.batch([
        db.prepare("DELETE FROM rooms WHERE code=?").bind(code),
        db.prepare("DELETE FROM players WHERE code=?").bind(code),
        db.prepare("DELETE FROM answers WHERE code=?").bind(code),
      ]);
      return json({ ok: true });
    }

    if (b.a === "answer") {
      const p = await db.prepare("SELECT name FROM players WHERE code=? AND id=?").bind(code, clean(b.id, 20)).first();
      if (!p) return json({ error: "Please join the game again." }, 403);
      const room = await db.prepare("SELECT state FROM rooms WHERE code=?").bind(code).first();
      if (!room) return json({ error: "The game has finished." }, 404);
      const s = JSON.parse(room.state || "{}");
      if (s.phase !== "q" || s.qi !== (b.qi | 0)) return json({ error: "Too late – this question has closed." });
      await db.prepare("INSERT OR IGNORE INTO answers(code, id, qi, k, ms, at) VALUES(?,?,?,?,?,?)")
        .bind(code, clean(b.id, 20), b.qi | 0, Math.max(0, Math.min(5, b.k | 0)), Math.max(0, Math.min(600000, b.ms | 0)), now).run();
      return json({ ok: true });
    }

    if (b.a === "join") {
      const room = await db.prepare("SELECT state, updated FROM rooms WHERE code=?").bind(code).first();
      if (!room || now - room.updated > CLOSED_AFTER) return json({ error: "No game with that PIN. Check the numbers on your teacher's screen." }, 404);
      const id = rand(16);
      await db.prepare("INSERT INTO players(code, id, name, team, joined) VALUES(?,?,?,?,?)")
        .bind(code, id, clean(b.name, 20) || "Player", b.team | 0, now).run();
      return json({ id });
    }

    if (b.a === "team") {
      const room = await db.prepare("SELECT state FROM rooms WHERE code=?").bind(code).first();
      if (!room) return json({ error: "The game has finished." }, 404);
      if (JSON.parse(room.state || "{}").started) return json({ error: "The game has started, so teams are locked." }, 409);
      await db.prepare("UPDATE players SET team=? WHERE code=? AND id=?").bind(b.team | 0, code, clean(b.id, 20)).run();
      return json({ ok: true });
    }

    if (b.a === "move") {
      const p = await db.prepare("SELECT name, team FROM players WHERE code=? AND id=?").bind(code, clean(b.id, 20)).first();
      if (!p) return json({ error: "Please join the game again." }, 403);
      const room = await db.prepare("SELECT state FROM rooms WHERE code=?").bind(code).first();
      if (!room) return json({ error: "The game has finished." }, 404);
      const s = JSON.parse(room.state || "{}");
      if (!s.started) return json({ error: "Wait for your teacher to start the game." });
      if (s.over) return json({ error: "This round is over." });
      if (s.turn !== p.team) return json({ error: "It's not your team's turn." });
      const req = JSON.stringify({ team: p.team, col: b.col | 0, name: p.name });
      const res = await db.prepare("UPDATE rooms SET req=?, reqid=reqid+1 WHERE code=? AND req IS NULL").bind(req, code).run();
      if (!res.meta.changes) return json({ error: "Wait a moment, a move is already on its way." });
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    if (/no such table/i.test(String(e))) return json({ error: "No game with that PIN." }, 404);
    return json({ error: "Server error: " + String(e.message || e) }, 500);
  }
}
