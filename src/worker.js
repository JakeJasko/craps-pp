import { DurableObject } from 'cloudflare:workers';
import * as E from './engine.js';
import * as C from './chaos.js';
import * as D from './drinks.js';
import * as B from './bots.js';
import { isValidEmote, SERVER_EMOTE_COOLDOWN_MS } from './emotes.js';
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
    if (url.pathname === '/api/table' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      let winTarget;
      try {
        winTarget = E.normalizeWinTarget(body.winTarget);
      } catch (err) {
        if (err instanceof E.BetError) return json({ error: err.message }, 400);
        throw err;
      }
      const chaosLevel = C.normalizeChaosLevel(body.chaosLevel);
      if (!chaosLevel) return json({ error: 'Invalid chaos level' }, 400);
      const code = randomCode();
      const stub = env.TABLE.get(env.TABLE.idFromName(code));
      await stub.configure({ winTarget, chaosLevel });
      return json({ code, winTarget, chaosLevel });
    }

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
    this.nextWaitressAt = 0;
    this.nextBotChatterAt = 0;
    this.mgFinishReceived = false;
    this.lastEmoteAt = new Map();
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('table');
      this.table = saved || E.newTable();
      // Backfill new chaos & waitress fields for tables persisted before Craps++.
      if (!this.table.chaosLevel) this.table.chaosLevel = 'unhinged';
      if (this.table.minigame === undefined) this.table.minigame = null;
      if (this.table.disasterSeq === undefined) this.table.disasterSeq = 0;
      if (this.table.lastDisaster === undefined) this.table.lastDisaster = null;
      if (this.table.activeWeather === undefined) this.table.activeWeather = null;
      if (this.table.waitress === undefined) this.table.waitress = null;
      if (this.table.waitressSeq === undefined) this.table.waitressSeq = 0;
      if (this.table.rollsSinceWaitress === undefined) this.table.rollsSinceWaitress = 0;
      if (this.table.nextWaitressRollTarget === undefined) this.table.nextWaitressRollTarget = 4;
      if (this.table.winTarget === undefined) this.table.winTarget = null;
      if (this.table.winner === undefined) this.table.winner = null;
      if (this.table.gameNumber === undefined) this.table.gameNumber = 1;
      if (this.table.botsEnabled === undefined) this.table.botsEnabled = true;
      if (!Array.isArray(this.table.shooterMinigames)) this.table.shooterMinigames = [];
      for (const p of Object.values(this.table.players || {})) D.ensurePlayerDrinkState(p);
    });
  }

  async configure({ winTarget, chaosLevel } = {}) {
    if (this.table.rollNo === 0 && Object.keys(this.table.players).length === 0) {
      this.table.winTarget = E.normalizeWinTarget(winTarget);
      const normalized = C.normalizeChaosLevel(chaosLevel);
      this.table.chaosLevel = normalized || C.DEFAULT_CHAOS_LEVEL;
      if (this.table.chaosLevel === 'classic') C.enterClassicMode(this.table);
      await this.save();
    }
    return { winTarget: this.table.winTarget, chaosLevel: this.table.chaosLevel };
  }

  chaosOn() {
    return C.isChaosEnabled(this.table.chaosLevel);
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
    B.syncTableBots(this.table);
    B.runBotBettingRound(this.table);
    if (firstTime) this.recordLeaderboard([{ id: me.id, tables: 1 }]);
    await this.save();
    await this.ensureAmbientAlarm();
    this.broadcast({ t: 'state' });
    this.emitBotChatter('human_join', {}, 700);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  lb() {
    return this.env.LEADERBOARD.get(this.env.LEADERBOARD.idFromName('global'));
  }

  async save() {
    await this.ctx.storage.put('table', this.table);
  }

  hasConnectedPlayers() {
    return Object.values(this.table.players).some((p) => p.connected && !p.isBot);
  }

  hasConnectedBots() {
    return Object.values(this.table.players).some((p) => p.connected && p.isBot);
  }

  recordLeaderboard(updates) {
    if (!Array.isArray(updates) || !updates.length) return;
    const filtered = updates.filter((u) => u && u.id && !this.table.players[u.id]?.isBot);
    if (filtered.length) this.ctx.waitUntil(this.lb().record(filtered));
  }

  emitBotChatter(context = 'idle', extra = {}, delayMs = 0) {
    const chatter = B.pickBotChatter(this.table, context, extra);
    if (!chatter) return;
    this.relay(null, {
      t: 'emote',
      ...chatter,
      ...(delayMs ? { delayMs } : {}),
      ts: Date.now(),
    });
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

  async syncNextAlarm(opts = {}) {
    const t = this.table;
    const now = Date.now();
    if (t.minigame) {
      const target =
        t.minigame.phase === 'playing' ? t.minigame.phaseEndsAt + 2500 : t.minigame.phaseEndsAt;
      await this.scheduleAlarmAt(target);
      return;
    }
    if (t.winner) return;
    if (!this.hasConnectedPlayers()) return;

    const candidates = [];
    if (this.chaosOn()) {
      if (opts.forceAmbient || this.nextAmbientAt <= now + 500) {
        this.nextAmbientAt = now + C.getAmbientDelayMs(t.chaosLevel);
      }
      if (!t.waitress?.active && (opts.forceWaitress || this.nextWaitressAt <= now + 500)) {
        this.nextWaitressAt = now + D.getWaitressDelayMs(t.chaosLevel);
      }
      if (this.nextAmbientAt > 0) candidates.push(this.nextAmbientAt);
      if (t.waitress?.active && t.waitress.leavesAt) {
        candidates.push(t.waitress.leavesAt);
      } else if (this.nextWaitressAt > 0) {
        candidates.push(this.nextWaitressAt);
      }
    } else {
      this.nextAmbientAt = 0;
      this.nextWaitressAt = 0;
    }
    if (this.hasConnectedBots() && (opts.forceChatter || this.nextBotChatterAt <= now + 500)) {
      this.nextBotChatterAt = now + B.getBotChatterDelayMs(t.chaosLevel);
    } else if (!this.hasConnectedBots()) {
      this.nextBotChatterAt = 0;
    }
    if (this.hasConnectedBots() && this.nextBotChatterAt > 0) {
      candidates.push(this.nextBotChatterAt);
    }
    const earliest = Math.min(...candidates.filter((ts) => Number.isFinite(ts) && ts > 0));
    if (Number.isFinite(earliest)) {
      await this.scheduleAlarmAt(earliest);
    }
  }

  async ensureAmbientAlarm(forceReschedule = false) {
    await this.syncNextAlarm({ forceAmbient: forceReschedule });
  }

  async triggerWaitressVisit(now = Date.now(), extraPayload = null) {
    const t = this.table;
    if (t.minigame) return null;
    const waitress = D.createWaitressVisit(t, now);
    this.nextWaitressAt = 0;
    await this.save();
    await this.syncNextAlarm();
    if (extraPayload) {
      this.broadcast({ ...extraPayload, waitress });
    } else {
      this.broadcast({ t: 'waitress_arrive', waitress });
    }
    if (Math.random() < 0.65) this.emitBotChatter('waitress', {}, 900);
    return waitress;
  }

  async startMinigame(type, triggerRoll, now) {
    const t = this.table;
    this.mgFinishReceived = false;
    t.waitress = null; // dismiss waitress so overlays never collide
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
    const winner = E.checkWinner(t, now);
    if (winner && settled) {
      if (!Array.isArray(settled.leaderboardUpdates)) settled.leaderboardUpdates = [];
      settled.leaderboardUpdates.push({ id: winner.id, tableWins: 1 });
    }
    mg.phase = 'outro';
    mg.phaseEndsAt = now + mg.meta.outroMs;
    await this.save();
    await this.scheduleAlarmAt(mg.phaseEndsAt);
    this.broadcast({ t: 'mg_outro', minigame: mg, summary: settled?.summaryText });
    if (settled?.leaderboardUpdates?.length) {
      this.recordLeaderboard(settled.leaderboardUpdates);
    }
  }

  async triggerDisaster(kind = null, now = Date.now(), extraPayload = null) {
    const t = this.table;
    const { disaster, leaderboardUpdates } = C.applyDisaster(t, kind, Math.random, now);
    const winner = E.checkWinner(t, now);
    if (winner) {
      t.waitress = null;
      leaderboardUpdates.push({ id: winner.id, tableWins: 1 });
      await this.save();
      this.broadcast({ ...(extraPayload || { t: 'disaster' }), disaster, winner });
      if (leaderboardUpdates.length) {
        this.recordLeaderboard(leaderboardUpdates);
      }
      return disaster;
    }
    await this.save();
    if (extraPayload) {
      this.broadcast({ ...extraPayload, disaster });
    } else {
      this.broadcast({ t: 'disaster', disaster });
    }
    if (leaderboardUpdates.length) {
      this.recordLeaderboard(leaderboardUpdates);
    }
    await this.ensureAmbientAlarm(true);
    return disaster;
  }

  async resolveAndBroadcastRoll(d1, d2, now, forceMinigameType = null) {
    const t = this.table;
    const usedBeforeRoll = Array.isArray(t.shooterMinigames) ? [...t.shooterMinigames] : [];
    const roll = E.resolveRoll(t, d1, d2, now);
    const updates = Object.entries(roll.results).map(([pid, r]) => ({
      id: pid,
      net: r.net,
      bigWin: r.won,
      ...(r.chaosGain ? { chaosPoints: r.chaosGain } : {}),
    }));
    if (roll.shooter) updates.push({ id: roll.shooter, rollsShot: 1 });
    if (updates.length) this.recordLeaderboard(updates);

    const winner = E.checkWinner(t, now);
    if (winner) {
      t.waitress = null;
      this.recordLeaderboard([{ id: winner.id, tableWins: 1 }]);
      await this.save();
      this.broadcast({ t: 'roll', roll, winner });
      return;
    }

    const naturalMgType = forceMinigameType ? null : C.pickMinigameForRoll(roll, usedBeforeRoll, t.chaosLevel);
    const mgType = forceMinigameType || naturalMgType;
    if (mgType) {
      if (naturalMgType && !roll.sevenOut) {
        if (!Array.isArray(t.shooterMinigames)) t.shooterMinigames = [];
        if (!t.shooterMinigames.includes(naturalMgType)) t.shooterMinigames.push(naturalMgType);
      }
      const mg = await this.startMinigame(mgType, roll, now);
      this.broadcast({ t: 'roll', roll, minigame: mg });
      return;
    }

    const botRes = B.runBotBettingRound(t);
    const botExtra = botRes.bailouts.length ? { botBailouts: botRes.bailouts } : {};

    if (C.shouldTriggerPostRollDisaster(t.chaosLevel)) {
      await this.triggerDisaster(null, now, { t: 'roll', roll, ...botExtra });
      return;
    }

    if (this.chaosOn() && !t.waitress?.active && t.rollsSinceWaitress >= (t.nextWaitressRollTarget || 4)) {
      const waitress = D.createWaitressVisit(t, now);
      this.nextWaitressAt = 0;
      await this.save();
      await this.syncNextAlarm();
      this.broadcast({ t: 'roll', roll, waitress, ...botExtra });
      if (Math.random() < 0.65) this.emitBotChatter('waitress', {}, 1500);
      return;
    }

    await this.save();
    await this.syncNextAlarm();
    this.broadcast({ t: 'roll', roll, ...botExtra });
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
          B.syncTableBots(t);
          B.runBotBettingRound(t);
          await this.save();
          if (!t.winner) await this.ensureAmbientAlarm(true);
          this.broadcast({ t: 'mg_end', ...(t.winner ? { winner: t.winner } : {}) });
          return;
        }
        // Unknown phase safety net
        t.minigame = null;
        this.mgFinishReceived = false;
        await this.save();
        this.broadcast({ t: 'mg_end', ...(t.winner ? { winner: t.winner } : {}) });
        return;
      }

      if (t.winner) return;
      // Waitress departure / arrival & ambient mid-betting natural disaster!
      if (!this.hasConnectedPlayers()) return;
      if (t.waitress?.active && now + 500 >= t.waitress.leavesAt) {
        const leftName = t.waitress.name;
        t.waitress = null;
        this.nextWaitressAt = now + D.getWaitressDelayMs(t.chaosLevel);
        await this.save();
        await this.syncNextAlarm();
        this.broadcast({ t: 'waitress_leave', name: leftName });
        return;
      }
      if (this.chaosOn()) {
        if (!t.waitress?.active && this.nextWaitressAt > 0 && now + 500 >= this.nextWaitressAt) {
          await this.triggerWaitressVisit(now);
          return;
        }
        if (this.nextAmbientAt > 0 && now + 500 >= this.nextAmbientAt) {
          await this.triggerDisaster(null, now);
          return;
        }
      }
      if (this.hasConnectedBots() && this.nextBotChatterAt > 0 && now + 500 >= this.nextBotChatterAt) {
        this.emitBotChatter('idle');
        this.nextBotChatterAt = now + B.getBotChatterDelayMs(t.chaosLevel);
        await this.syncNextAlarm();
        return;
      }
      await this.syncNextAlarm();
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
        case 'bet': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          const requestedKey = String(msg.key);
          const slip = this.chaosOn()
            ? D.applyDrunkBetSlip(t, id, requestedKey, msg.amount)
            : { key: requestedKey, slipped: false, sideHiccup: null };
          E.placeBet(t, id, slip.key, msg.amount);
          let hiccupPlaced = null;
          if (slip.sideHiccup && t.players[id]?.bankroll >= slip.sideHiccup.amount) {
            try {
              E.placeBet(t, id, slip.sideHiccup.key, slip.sideHiccup.amount);
              hiccupPlaced = slip.sideHiccup;
            } catch {}
          }
          if (slip.slipped || hiccupPlaced) {
            await this.save();
            await this.syncNextAlarm();
            this.broadcast({
              t: 'drunk_slip',
              playerId: id,
              name: t.players[id]?.name || 'Player',
              fromKey: slip.fromKey,
              toKey: slip.toKey,
              sideHiccup: hiccupPlaced,
              quip: slip.quip,
            });
            return;
          }
          if (Number(msg.amount) >= 100 && Math.random() < 0.35) {
            this.emitBotChatter('big_bet', {}, 450);
          }
          break;
        }
        case 'drink_order': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (!this.chaosOn()) throw new E.BetError('No bar service at a Classic table');
          if (t.minigame) throw new E.BetError('Finish the mini-game before ordering!');
          const r = D.orderDrink(t, id, String(msg.drinkId || ''), Number(msg.tip) || 0, now);
          await this.save();
          await this.syncNextAlarm();
          if (r.leaderboardUpdates?.length) {
            this.recordLeaderboard(r.leaderboardUpdates);
          }
          this.broadcast({
            t: 'drink_event',
            event: r.event,
            blackout: r.blackout,
            punishment: r.punishment,
          });
          return;
        }
        case 'drink_social': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (!this.chaosOn()) throw new E.BetError('No bar service at a Classic table');
          if (t.minigame) throw new E.BetError('Finish the mini-game first!');
          const action = String(msg.action || '');
          let r;
          if (action === 'shot') {
            r = D.sendCursedShot(t, id, String(msg.targetId || ''), now);
          } else if (action === 'round') {
            r = D.buyRound(t, id, now);
          } else {
            throw new E.BetError('Unknown bar action');
          }
          await this.save();
          await this.syncNextAlarm();
          if (r.leaderboardUpdates?.length) {
            this.recordLeaderboard(r.leaderboardUpdates);
          }
          this.broadcast({
            t: 'drink_event',
            event: r.event,
            blackout: r.blackout,
            blackouts: r.blackouts,
          });
          return;
        }
        case 'remove':
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          E.removeBet(t, id, String(msg.key));
          break;
        case 'clear':
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (t.minigame) throw new E.BetError('Bets are locked during the mini-game!');
          E.clearBets(t, id);
          break;
        case 'refill':
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          E.refill(t, id);
          if (t.players[id]) {
            this.recordLeaderboard([{ id, bailouts: 1 }]);
          }
          await this.save();
          this.broadcast({ t: 'bailout', playerId: id, name: t.players[id]?.name || 'Player' });
          return;
        case 'skip': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          if (t.minigame) throw new E.BetError('Mini-game in progress!');
          const idle = now - Math.max(t.shooterSince, t.lastRollAt);
          if (t.shooter !== id && idle < SKIP_AFTER_MS)
            throw new E.BetError(`You can skip the shooter after ${Math.ceil((SKIP_AFTER_MS - idle) / 1000)}s`);
          E.advanceShooter(t, now);
          break;
        }
        case 'roll': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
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
          if (t.minigame && level === 'classic') throw new E.BetError('Wait for the mini-game to finish');
          const wasClassic = t.chaosLevel === 'classic';
          t.chaosLevel = level;
          if (level === 'classic') {
            C.enterClassicMode(t);
            this.nextAmbientAt = 0;
            this.nextWaitressAt = 0;
          } else if (wasClassic) {
            this.nextAmbientAt = 0;
            this.nextWaitressAt = 0;
          }
          await this.save();
          await this.ensureAmbientAlarm(true);
          this.broadcast({ t: 'state', notice: `Chaos set to ${C.CHAOS_LEVELS[level].label}` });
          return;
        }
        case 'force_chaos': {
          if (t.winner) throw new E.BetError('Table won! Click Play Again or Continue Endless.');
          const mode = String(msg.mode || '');
          if (!this.chaosOn() && ['disaster', 'minigame', 'waitress', 'blackout'].includes(mode)) {
            throw new E.BetError('Chaos is off at this table (Classic Craps)');
          }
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
          if (mode === 'waitress') {
            if (t.minigame) throw new E.BetError('Finish the mini-game first!');
            await this.triggerWaitressVisit(now);
            return;
          }
          if (mode === 'blackout') {
            if (t.minigame) throw new E.BetError('Finish the mini-game first!');
            const blackout = D.triggerBlackout(t, id, now);
            await this.save();
            this.recordLeaderboard([{ id, chaosPoints: 40, blackouts: 1 }]);
            this.broadcast({ t: 'drink_event', blackout, blackouts: [blackout] });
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
            B.syncTableBots(t);
            B.runBotBettingRound(t);
            await this.save();
            if (!t.winner) await this.ensureAmbientAlarm(true);
            this.broadcast({ t: 'mg_end', ...(t.winner ? { winner: t.winner } : {}) });
          }
          return;
        }
        case 'table_reset': {
          if (t.minigame) throw new E.BetError('Mini-game in progress!');
          if (!t.winner) throw new E.BetError('Game is still in progress');
          const by = t.players[id]?.name || 'Someone';
          E.resetTableForNewGame(t, msg.winTarget !== undefined ? { winTarget: msg.winTarget } : {}, now);
          B.syncTableBots(t);
          B.runBotBettingRound(t);
          this.nextAmbientAt = 0;
          this.nextWaitressAt = 0;
          this.nextBotChatterAt = 0;
          await this.save();
          await this.ensureAmbientAlarm(true);
          const targetLabel = t.winTarget ? `$${t.winTarget.toLocaleString()}` : 'Endless';
          this.broadcast({
            t: 'table_reset',
            by,
            gameNumber: t.gameNumber,
            notice: `${by} started Game #${t.gameNumber} (Target: ${targetLabel})!`,
          });
          return;
        }
        case 'table_continue_endless': {
          if (t.minigame) throw new E.BetError('Mini-game in progress!');
          if (!t.winner) return;
          const by = t.players[id]?.name || 'Someone';
          E.continueEndless(t);
          B.syncTableBots(t);
          B.runBotBettingRound(t);
          this.nextAmbientAt = 0;
          this.nextWaitressAt = 0;
          this.nextBotChatterAt = 0;
          await this.save();
          await this.ensureAmbientAlarm(true);
          this.broadcast({
            t: 'table_endless',
            by,
            notice: `${by} switched the table to Endless mode!`,
          });
          return;
        }
        case 'toggle_bots': {
          t.botsEnabled = msg.enabled !== undefined ? Boolean(msg.enabled) : !(t.botsEnabled !== false);
          B.syncTableBots(t);
          if (t.botsEnabled) B.runBotBettingRound(t);
          await this.save();
          await this.syncNextAlarm({ forceChatter: t.botsEnabled });
          this.broadcast({
            t: 'state',
            notice: t.botsEnabled ? 'Table bots enabled (Auto-Fill)' : 'Table bots disabled',
          });
          return;
        }
        case 'bot_emote': {
          if (t.botsEnabled === false) {
            t.botsEnabled = true;
            B.syncTableBots(t);
            B.runBotBettingRound(t);
            await this.save();
            await this.syncNextAlarm({ forceChatter: true });
            this.broadcast({ t: 'state' });
          } else if (!this.hasConnectedBots()) {
            B.syncTableBots(t);
            if (this.hasConnectedBots()) {
              B.runBotBettingRound(t);
              await this.save();
              this.broadcast({ t: 'state' });
            }
          }
          this.emitBotChatter('idle');
          return;
        }
        case 'emote': {
          const emote = String(msg.emote || '');
          if (!isValidEmote(emote)) return;
          const last = this.lastEmoteAt.get(id) || 0;
          if (now - last < SERVER_EMOTE_COOLDOWN_MS) return;
          this.lastEmoteAt.set(id, now);
          this.relay(ws, {
            t: 'emote',
            playerId: id,
            name: t.players[id]?.name || 'Player',
            emote,
            lineIdx: Math.max(0, Math.floor(Number(msg.lineIdx) || 0)),
            ts: now,
          });
          if (Math.random() < 0.45) {
            this.emitBotChatter('human_emote', { emote }, 1050);
          }
          return;
        }
        case 'ping':
          return ws.send(JSON.stringify({ t: 'pong' }));
        default:
          return;
      }
    } catch (err) {
      if (err instanceof E.BetError || err instanceof D.DrinkError) {
        return ws.send(JSON.stringify({ t: 'error', msg: err.message }));
      }
      throw err;
    }
    await this.save();
    await this.syncNextAlarm();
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
    this.lastEmoteAt.delete(id);
    E.setConnected(this.table, id, false);
    B.syncTableBots(this.table);
    if (this.hasConnectedPlayers()) B.runBotBettingRound(this.table);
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
      'drinks_ordered INTEGER NOT NULL DEFAULT 0',
      'blackouts INTEGER NOT NULL DEFAULT 0',
      'table_wins INTEGER NOT NULL DEFAULT 0',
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
          bailouts = bailouts + ?,
          drinks_ordered = drinks_ordered + ?,
          blackouts = blackouts + ?,
          table_wins = table_wins + ?
         WHERE id = ?`,
        u.net || 0,
        u.bigWin || 0,
        u.rollsShot || 0,
        u.tables || 0,
        u.chaosPoints || 0,
        u.minigameWins || 0,
        u.chipsFried || 0,
        u.bailouts || 0,
        u.drinksOrdered || 0,
        u.blackouts || 0,
        u.tableWins || 0,
        u.id,
      );
    }
  }

  async top(n) {
    return this.sql
      .exec(
        `SELECT name, net, big_win AS bigWin, rolls_shot AS rollsShot, tables,
                chaos_points AS chaosPoints, minigame_wins AS minigameWins,
                chips_fried AS chipsFried, bailouts,
                drinks_ordered AS drinksOrdered, blackouts,
                table_wins AS tableWins
         FROM players WHERE tables > 0 ORDER BY net DESC, table_wins DESC, chaos_points DESC, big_win DESC LIMIT ?`,
        n,
      )
      .toArray();
  }
}
