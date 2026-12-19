import { DurableObject } from 'cloudflare:workers';
import * as E from './engine.js';
import * as C from './chaos.js';
import indexHtml from '../public/index.html';
import styleCss from '../public/style.css';
import appJs from '../public/app.js';

const page = (body, type) =>
  new Response(body, { headers: { 'content-type': type, 'cache-control': 'no-cache' } });

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');

const ROLL_COOLDOWN_MS = 2200;
const SKIP_AFTER_MS = 30000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const lb = env.LEADERBOARD.get(env.LEADERBOARD.idFromName('global'));

    if (url.pathname === '/api/join' && req.method === 'POST') {
      const { name, pin } = await req.json().catch(() => ({}));
      const r = await lb.join(String(name || ''), String(pin || ''));
      return json(r, r.error ? 400 : 200);
    }
    if (url.pathname === '/api/me') {
      const me = await lb.verify(url.searchParams.get('token') || '');
      return me ? json(me) : json({ error: 'Unknown player' }, 401);
    }
    if (url.pathname === '/api/leaderboard') return json(await lb.top(50));
    if (url.pathname === '/api/table' && req.method === 'POST') return json({ code: randomCode() });

    const m = url.pathname.match(/^\/api\/table\/([A-Z0-9]{4})\/ws$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'Expected websocket' }, 426);
      const stub = env.TABLE.get(env.TABLE.idFromName(m[1]));
      return stub.fetch(req);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    if (url.pathname === '/style.css') return page(styleCss, 'text/css; charset=utf-8');
    if (url.pathname === '/app.js') return page(appJs, 'text/javascript; charset=utf-8');
    return page(indexHtml, 'text/html; charset=utf-8');
  },
};

// One instance per table code. Owns the table state, WebSockets, mini-games, and disaster alarms.
export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.nextAmbientAt = 0;
    this.mgFinishReceived = false;
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('table');
      this.table = saved || E.newTable();
      // Backfill new chaos fields for tables persisted before Craps++.
      if (!this.table.chaosLevel) this.table.chaosLevel = 'unhinged';
      if (this.table.minigame === undefined) this.table.minigame = null;
      if (this.table.disasterSeq === undefined) this.table.disasterSeq = 0;
      if (this.table.lastDisaster === undefined) this.table.lastDisaster = null;
      if (this.table.activeWeather === undefined) this.table.activeWeather = null;
    });
  }

  async fetch(req) {
    const token = new URL(req.url).searchParams.get('token') || '';
    const me = await this.lb().verify(token);
    if (!me) return new Response('Unknown player', { status: 401 });

    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ id: me.id });

    const firstTime = !this.table.players[me.id];
    E.addPlayer(this.table, me);
    if (firstTime) this.ctx.waitUntil(this.lb().record([{ id: me.id, tables: 1 }]));
    await this.save();
    await this.ensureAmbientAlarm();
    this.broadcast({ t: 'state' });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  lb() {
    return this.env.LEADERBOARD.get(this.env.LEADERBOARD.idFromName('global'));
  }

  async save() {
    await this.ctx.storage.put('table', this.table);
  }

  hasConnectedPlayers() {
    return Object.values(this.table.players).some((p) => p.connected);
  }

  broadcast(msg) {
    const data = JSON.stringify({ ...msg, table: this.table, now: Date.now() });
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(data);
      } catch {}
    }
  }

  relay(exceptWs, msg) {
    const data = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exceptWs) continue;
      try {
        ws.send(data);
      } catch {}
    }
  }

  async scheduleAlarmAt(ts) {
    try {
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 200, ts));
    } catch {}
  }

  async ensureAmbientAlarm(forceReschedule = false) {
    const t = this.table;
    if (t.minigame) return; // mini-game owns the alarm right now
    if (!this.hasConnectedPlayers()) return;
    const now = Date.now();
    if (!forceReschedule && this.nextAmbientAt > now + 500) return;
    const delay = C.getAmbientDelayMs(t.chaosLevel);
    this.nextAmbientAt = now + delay;
    await this.scheduleAlarmAt(this.nextAmbientAt);
  }

  async startMinigame(type, triggerRoll, now) {
    const t = this.table;
    this.mgFinishReceived = false;
    const mg = C.createMinigame(t, type, triggerRoll, now);
    t.minigame = mg;
    await this.save();
    await this.scheduleAlarmAt(mg.phaseEndsAt);
    return mg;
  }

  async advanceMinigameToCountdown(now) {
    const mg = this.table.minigame;
    if (!mg) return;
    mg.phase = 'countdown';
    mg.phaseEndsAt = now + mg.meta.countdownMs;
    await this.save();
    await this.scheduleAlarmAt(mg.phaseEndsAt);
    this.broadcast({ t: 'mg_phase', minigame: mg });
  }

  async settleAndEnterOutro(rawScores, now) {
    const t = this.table;
    const mg = t.minigame;
    if (!mg) return;
    if (this.mgFinishReceived && mg.phase === 'outro') return;
    this.mgFinishReceived = true;
    const settled = C.settleMinigame(t, rawScores, now);
    mg.phase = 'outro';
    mg.phaseEndsAt = now + mg.meta.outroMs;
    await this.save();
    await this.scheduleAlarmAt(mg.phaseEndsAt);
    this.broadcast({ t: 'mg_outro', minigame: mg, summary: settled?.summaryText });
    if (settled?.leaderboardUpdates?.length) {
      this.ctx.waitUntil(this.lb().record(settled.leaderboardUpdates));
    }
  }

  async triggerDisaster(kind = null, now = Date.now(), extraPayload = null) {
    const t = this.table;
    const { disaster, leaderboardUpdates } = C.applyDisaster(t, kind, Math.random, now);
    await this.save();
    if (extraPayload) {
      this.broadcast({ ...extraPayload, disaster });
    } else {
      this.broadcast({ t: 'disaster', disaster });
    }
    if (leaderboardUpdates.length) {
      this.ctx.waitUntil(this.lb().record(leaderboardUpdates));
    }
    await this.ensureAmbientAlarm(true);
    return disaster;
  }

  async resolveAndBroadcastRoll(d1, d2, now, forceMinigameType = null) {
    const t = this.table;
    const roll = E.resolveRoll(t, d1, d2, now);
    const updates = Object.entries(roll.results).map(([pid, r]) => ({ id: pid, net: r.net, bigWin: r.won }));
    if (roll.shooter) updates.push({ id: roll.shooter, rollsShot: 1 });
    if (updates.length) this.ctx.waitUntil(this.lb().record(updates));

    const mgType = forceMinigameType || C.detectMinigameTrigger(roll);
    if (mgType) {
      const mg = await this.startMinigame(mgType, roll, now);
      this.broadcast({ t: 'roll', roll, minigame: mg });
      return;
    }

    if (C.shouldTriggerPostRollDisaster(t.chaosLevel)) {
      await this.triggerDisaster(null, now, { t: 'roll', roll });
      return;
    }

    await this.save();
    await this.ensureAmbientAlarm();
    this.broadcast({ t: 'roll', roll });
  }

  async alarm() {
    try {
      const t = this.table;
      const now = Date.now();
      if (t.minigame) {
        const mg = t.minigame;
        if (mg.phase === 'morph') {
          mg.phase = 'intro';
          mg.phaseEndsAt = now + mg.meta.introTimeoutMs;
          await this.save();
          await this.scheduleAlarmAt(mg.phaseEndsAt);
          this.broadcast({ t: 'mg_phase', minigame: mg });
          return;
        }
        if (mg.phase === 'intro') {
          // Failsafe auto-start so nobody stays stuck waiting forever.
          await this.advanceMinigameToCountdown(now);
          return;
        }
        if (mg.phase === 'countdown') {
          mg.phase = 'playing';
          mg.phaseEndsAt = now + mg.meta.durationMs;
          await this.save();
          // Give clients a 2.5s grace buffer past durationMs to send final scores before fallback settlement.
          await this.scheduleAlarmAt(mg.phaseEndsAt + 2500);
          this.broadcast({ t: 'mg_phase', minigame: mg });
          return;
        }
        if (mg.phase === 'playing') {
          const fallback = C.generateFallbackScores(mg);
          await this.settleAndEnterOutro(fallback, now);
          return;
        }
        if (mg.phase === 'outro') {
          t.minigame = null;
          this.mgFinishReceived = false;
          t.activeWeather = null;
          await this.save();
          await this.ensureAmbientAlarm(true);
          this.broadcast({ t: 'mg_end' });
          return;
        }
        // Unknown phase safety net
        t.minigame = null;
        this.mgFinishReceived = false;
        await this.save();
        this.broadcast({ t: 'mg_end' });
        return;
      }

      // Ambient mid-betting natural disaster!
      if (!this.hasConnectedPlayers()) return;
      if (now + 500 >= this.nextAmbientAt) {
        await this.triggerDisaster(null, now);
      } else {
        await this.scheduleAlarmAt(this.nextAmbientAt);
      }
    } catch (err) {
      // Safety net: never leave table wedged in a broken mini-game state.
      if (this.table?.minigame) {
        this.table.minigame = null;
        this.mgFinishReceived = false;
        try {
          await this.save();
          this.broadcast({ t: 'mg_end' });
        } catch {}
      }
    }
  }

  async webSocketMessage(ws, raw) {
    const { id } = ws.deserializeAttachment() || {};
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const t = this.table;
    const now = Date.now();
    try {
      switch (msg.t) {
        case 'bet':
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          E.placeBet(t, id, String(msg.key), msg.amount);
          break;
        case 'remove':
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          E.removeBet(t, id, String(msg.key));
          break;
        case 'clear':
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          E.clearBets(t, id);
          break;
        case 'refill':
          E.refill(t, id);
          if (t.players[id]) {
            this.ctx.waitUntil(this.lb().record([{ id, bailouts: 1 }]));
          }
          await this.save();
          this.broadcast({ t: 'bailout', playerId: id, name: t.players[id]?.name || 'Player' });
          return;
        case 'skip': {
          if (t.minigame) throw new E.BetError('Mini-game in progress!');
          const idle = now - Math.max(t.shooterSince, t.lastRollAt);
          if (t.shooter !== id && idle < SKIP_AFTER_MS)
            throw new E.BetError(`You can skip the shooter after ${Math.ceil((SKIP_AFTER_MS - idle) / 1000)}s`);
          E.advanceShooter(t, now);
          break;
        }
        case 'roll': {
          if (t.minigame) throw new E.BetError('Mini-game in progress!');
          if (t.shooter !== id) throw new E.BetError("You're not the shooter");
          if (now - t.lastRollAt < ROLL_COOLDOWN_MS) throw new E.BetError('Dice are still tumbling');
          const [d1, d2] = crypto.getRandomValues(new Uint32Array(2)).map((n) => (n % 6) + 1);
          await this.resolveAndBroadcastRoll(d1, d2, now);
          return;
        }
        case 'chaos_level': {
          const level = String(msg.level || '');
          if (!C.CHAOS_LEVELS[level]) throw new E.BetError('Invalid chaos level');
          t.chaosLevel = level;
          await this.save();
          await this.ensureAmbientAlarm(true);
          this.broadcast({ t: 'state', notice: `Chaos set to ${C.CHAOS_LEVELS[level].label}` });
          return;
        }
        case 'force_chaos': {
          const mode = String(msg.mode || '');
          if (mode === 'disaster') {
            if (t.minigame) throw new E.BetError('Finish the mini-game first!');
            const kind = C.DISASTER_KINDS.includes(msg.target) ? msg.target : null;
            await this.triggerDisaster(kind, now);
            return;
          }
          if (mode === 'minigame') {
            if (t.minigame) throw new E.BetError('A mini-game is already running!');
            const target = String(msg.target || '');
            if (!C.MINIGAME_META[target]) throw new E.BetError('Unknown mini-game');
            const fakeRolls = {
              mitosis: { d1: 1, d2: 1, total: 2 },
              brawl: { d1: 4, d2: 4, total: 8 },
              bowling: { d1: 3, d2: 4, total: 7 },
              launch: { d1: 5, d2: 6, total: 11 },
              hotpotato: { d1: 1, d2: 2, total: 3 },
            };
            const mg = await this.startMinigame(target, fakeRolls[target], now);
            this.broadcast({ t: 'mg_phase', minigame: mg });
            return;
          }
          if (mode === 'roll') {
            if (t.minigame) throw new E.BetError('Mini-game in progress!');
            const d1 = Math.min(6, Math.max(1, Math.floor(Number(msg.d1) || 1)));
            const d2 = Math.min(6, Math.max(1, Math.floor(Number(msg.d2) || 1)));
            await this.resolveAndBroadcastRoll(d1, d2, now);
            return;
          }
          throw new E.BetError('Unknown force_chaos mode');
        }
        case 'mg_ready': {
          if (!t.minigame || t.minigame.phase !== 'intro') return;
          C.markReady(t, id);
          if (C.allConnectedReady(t)) {
            await this.advanceMinigameToCountdown(now);
            return;
          }
          await this.save();
          this.broadcast({ t: 'mg_phase', minigame: t.minigame });
          return;
        }
        case 'mg_input': {
          // Ephemeral real-time relay: zero storage writes.
          if (!t.minigame || (t.minigame.phase !== 'playing' && t.minigame.phase !== 'countdown')) return;
          this.relay(ws, { t: 'mg_sync', from: id, payload: msg.payload, ts: now });
          return;
        }
        case 'mg_result': {
          if (!t.minigame || t.minigame.phase !== 'playing') return;
          if (this.mgFinishReceived) return;
          const scores = msg.scores && typeof msg.scores === 'object' ? msg.scores : C.generateFallbackScores(t.minigame);
          await this.settleAndEnterOutro(scores, now);
          return;
        }
        case 'mg_skip_outro': {
          if (t.minigame && t.minigame.phase === 'outro') {
            t.minigame = null;
            this.mgFinishReceived = false;
            t.activeWeather = null;
            await this.save();
            await this.ensureAmbientAlarm(true);
            this.broadcast({ t: 'mg_end' });
          }
          return;
        }
        case 'ping':
          return ws.send(JSON.stringify({ t: 'pong' }));
        default:
          return;
      }
    } catch (err) {
      if (err instanceof E.BetError) return ws.send(JSON.stringify({ t: 'error', msg: err.message }));
      throw err;
    }
    await this.save();
    await this.ensureAmbientAlarm();
    this.broadcast({ t: 'state' });
  }

  async webSocketClose(ws) {
    await this.dropSocket(ws);
  }
  async webSocketError(ws) {
    await this.dropSocket(ws);
  }

  async dropSocket(ws) {
    const { id } = ws.deserializeAttachment() || {};
    if (!id) return;
    const stillHere = this.ctx
      .getWebSockets()
      .some((s) => s !== ws && s.readyState === WebSocket.OPEN && s.deserializeAttachment()?.id === id);
    if (stillHere) return;
    E.setConnected(this.table, id, false);
    if (this.table.minigame && this.table.minigame.phase === 'intro' && C.allConnectedReady(this.table)) {
      await this.advanceMinigameToCountdown(Date.now());
      return;
    }
    await this.save();
    this.broadcast({ t: 'state' });
  }
}

// Single global instance: player identities (name + PIN) and lifetime stats.
export class Leaderboard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT UNIQUE NOT NULL,
      pin_hash TEXT NOT NULL, token TEXT UNIQUE NOT NULL, created INTEGER NOT NULL,
      net INTEGER NOT NULL DEFAULT 0, big_win INTEGER NOT NULL DEFAULT 0,
      rolls_shot INTEGER NOT NULL DEFAULT 0, tables INTEGER NOT NULL DEFAULT 0,
      fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0)`);
    // Safe additive migrations for Craps++ chaos stats.
    const cols = [
      'chaos_points INTEGER NOT NULL DEFAULT 0',
      'minigame_wins INTEGER NOT NULL DEFAULT 0',
      'chips_fried INTEGER NOT NULL DEFAULT 0',
      'bailouts INTEGER NOT NULL DEFAULT 0',
    ];
    for (const def of cols) {
      try {
        this.sql.exec(`ALTER TABLE players ADD COLUMN ${def}`);
      } catch {}
    }
  }

  async hash(id, pin) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${id}:${pin}`));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Claims a new name, or signs back in to an existing one with its PIN.
  async join(name, pin) {
    name = name.trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{N} _.'-]{1,16}$/u.test(name)) return { error: 'Name: 1–16 letters or numbers' };
    if (!/^\d{4}$/.test(pin)) return { error: 'PIN must be 4 digits' };
    const key = name.toLowerCase();
    const now = Date.now();
    const row = this.sql.exec('SELECT * FROM players WHERE name_key = ?', key).toArray()[0];

    if (!row) {
      const id = crypto.randomUUID();
      const token = crypto.randomUUID() + crypto.randomUUID();
      this.sql.exec(
        'INSERT INTO players (id, name, name_key, pin_hash, token, created) VALUES (?, ?, ?, ?, ?, ?)',
        id, name, key, await this.hash(id, pin), token, now,
      );
      return { id, name, token, created: true };
    }
    if (row.locked_until > now) return { error: 'Too many wrong PINs. Try again in a few minutes' };
    if ((await this.hash(row.id, pin)) !== row.pin_hash) {
      const fails = row.fails + 1;
      this.sql.exec(
        'UPDATE players SET fails = ?, locked_until = ? WHERE id = ?',
        fails >= 5 ? 0 : fails, fails >= 5 ? now + 10 * 60 * 1000 : 0, row.id,
      );
      return { error: 'That name is taken. Wrong PIN?' };
    }
    this.sql.exec('UPDATE players SET fails = 0 WHERE id = ?', row.id);
    return { id: row.id, name: row.name, token: row.token, created: false };
  }

  async verify(token) {
    if (!token) return null;
    const row = this.sql.exec('SELECT id, name FROM players WHERE token = ?', token).toArray()[0];
    return row ? { id: row.id, name: row.name } : null;
  }

  async record(updates) {
    for (const u of updates) {
      this.sql.exec(
        `UPDATE players SET
          net = net + ?,
          big_win = MAX(big_win, ?),
          rolls_shot = rolls_shot + ?,
          tables = tables + ?,
          chaos_points = chaos_points + ?,
          minigame_wins = minigame_wins + ?,
          chips_fried = chips_fried + ?,
          bailouts = bailouts + ?
         WHERE id = ?`,
        u.net || 0,
        u.bigWin || 0,
        u.rollsShot || 0,
        u.tables || 0,
        u.chaosPoints || 0,
        u.minigameWins || 0,
        u.chipsFried || 0,
        u.bailouts || 0,
        u.id,
      );
    }
  }

  async top(n) {
    return this.sql
      .exec(
        `SELECT name, net, big_win AS bigWin, rolls_shot AS rollsShot, tables,
                chaos_points AS chaosPoints, minigame_wins AS minigameWins,
                chips_fried AS chipsFried, bailouts
         FROM players WHERE tables > 0 ORDER BY net DESC, chaos_points DESC, big_win DESC LIMIT ?`,
        n,
      )
      .toArray();
  }
}
