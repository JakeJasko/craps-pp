import { DurableObject } from 'cloudflare:workers';
import * as E from './engine.js';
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

const ROLL_COOLDOWN_MS = 2500;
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

// One instance per table code. Owns the table state and every player's socket.
export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.table = (await ctx.storage.get('table')) || E.newTable();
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
    if (firstTime) this.lb().record([{ id: me.id, tables: 1 }]);
    await this.save();
    this.broadcast({ t: 'state' });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  lb() {
    return this.env.LEADERBOARD.get(this.env.LEADERBOARD.idFromName('global'));
  }

  async save() {
    await this.ctx.storage.put('table', this.table);
  }

  broadcast(msg) {
    const data = JSON.stringify({ ...msg, table: this.table, now: Date.now() });
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(data);
      } catch {}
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
          E.placeBet(t, id, String(msg.key), msg.amount);
          break;
        case 'remove':
          E.removeBet(t, id, String(msg.key));
          break;
        case 'clear':
          E.clearBets(t, id);
          break;
        case 'refill':
          E.refill(t, id);
          break;
        case 'skip': {
          const idle = now - Math.max(t.shooterSince, t.lastRollAt);
          if (t.shooter !== id && idle < SKIP_AFTER_MS)
            throw new E.BetError(`You can skip the shooter after ${Math.ceil((SKIP_AFTER_MS - idle) / 1000)}s`);
          E.advanceShooter(t, now);
          break;
        }
        case 'roll': {
          if (t.shooter !== id) throw new E.BetError("You're not the shooter");
          if (now - t.lastRollAt < ROLL_COOLDOWN_MS) throw new E.BetError('Dice are still tumbling');
          const [d1, d2] = crypto.getRandomValues(new Uint32Array(2)).map((n) => (n % 6) + 1);
          const roll = E.resolveRoll(t, d1, d2, now);
          await this.save();
          this.broadcast({ t: 'roll', roll });
          const updates = Object.entries(roll.results).map(([pid, r]) => ({ id: pid, net: r.net, bigWin: r.won }));
          if (roll.shooter) updates.push({ id: roll.shooter, rollsShot: 1 });
          if (updates.length) this.ctx.waitUntil(this.lb().record(updates));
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
        `UPDATE players SET net = net + ?, big_win = MAX(big_win, ?), rolls_shot = rolls_shot + ?,
         tables = tables + ? WHERE id = ?`,
        u.net || 0, u.bigWin || 0, u.rollsShot || 0, u.tables || 0, u.id,
      );
    }
  }

  async top(n) {
    return this.sql
      .exec(
        `SELECT name, net, big_win AS bigWin, rolls_shot AS rollsShot, tables FROM players
         WHERE tables > 0 ORDER BY net DESC, big_win DESC LIMIT ?`,
        n,
      )
      .toArray();
  }
}
