// Pure server-side auto-fill bot engine for Craps++.
// No I/O: the Table Durable Object owns persistence, alarms, and WebSockets.
import * as E from './engine.js';
import * as D from './drinks.js';

export const TARGET_TABLE_PLAYERS = 4;

export const BOT_ROSTER = [
  { id: 'bot_vic', name: 'Vegas Vic', color: '#4aa3e2', style: 'grinder', startBankroll: 1000 },
  { id: 'bot_tony', name: 'Big Tony', color: '#f08c3a', style: 'darkside', startBankroll: 1000 },
  { id: 'bot_sal', name: 'Broke Sal', color: '#b77be8', style: 'degen', startBankroll: 90 },
];

const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length) % arr.length];

export function syncTableBots(t, { targetPlayers = TARGET_TABLE_PLAYERS, now = Date.now() } = {}) {
  if (t.botsEnabled === undefined) t.botsEnabled = true;

  const humans = Object.values(t.players).filter((p) => p.connected && !p.isBot).length;
  const desired =
    !t.botsEnabled || humans === 0
      ? 0
      : Math.min(BOT_ROSTER.length, Math.max(0, targetPlayers - humans));

  const desiredBots = BOT_ROSTER.slice(0, desired);
  const desiredSet = new Set(desiredBots.map((b) => b.id));
  const addedIds = [];
  const removedIds = [];

  for (const bot of desiredBots) {
    let p = t.players[bot.id];
    if (!p) {
      p = {
        id: bot.id,
        name: bot.name,
        color: bot.color,
        isBot: true,
        botStyle: bot.style,
        startBankroll: bot.startBankroll,
        bankroll: bot.startBankroll,
        bets: {},
        connected: true,
        joinedAt: now,
        chaosPoints: 0,
        minigameWins: 0,
        chipsFried: 0,
        bailouts: 0,
        disastersSurvived: 0,
      };
      D.ensurePlayerDrinkState(p);
      t.players[bot.id] = p;
      t.order.push(bot.id);
      addedIds.push(bot.id);
    } else if (!p.connected) {
      D.ensurePlayerDrinkState(p);
      p.isBot = true;
      p.botStyle = bot.style;
      p.startBankroll = bot.startBankroll;
      p.connected = true;
      addedIds.push(bot.id);
    }
  }

  for (const p of Object.values(t.players)) {
    if (p.isBot && p.connected && !desiredSet.has(p.id)) {
      E.clearBets(t, p.id);
      p.connected = false;
      removedIds.push(p.id);
    }
  }

  // Always prefer connected human players as the shooter.
  if (humans > 0 && (!t.shooter || !t.players[t.shooter]?.connected || t.players[t.shooter]?.isBot)) {
    E.advanceShooter(t, now);
  }

  const activeBotIds = desiredBots.map((b) => b.id);
  return {
    changed: addedIds.length > 0 || removedIds.length > 0,
    addedIds,
    removedIds,
    activeBotIds,
  };
}

export function runBotBettingRound(t, rng = Math.random) {
  if (!t || t.winner || t.minigame) return { placedCount: 0, bailouts: [] };
  let placedCount = 0;
  const bailouts = [];

  for (const p of Object.values(t.players)) {
    if (!p.isBot || !p.connected) continue;

    const tryBet = (key, rawAmount) => {
      const amt = Math.floor(Math.min(p.bankroll, rawAmount) / 5) * 5;
      if (amt < 5) return false;
      try {
        E.placeBet(t, p.id, key, amt);
        placedCount++;
        return true;
      } catch {
        return false;
      }
    };

    if (p.bankroll < E.REFILL_BELOW && E.onTable(p) === 0) {
      if (rng() < 0.5) {
        try {
          E.refill(t, p.id);
          bailouts.push({ playerId: p.id, name: p.name });
        } catch {}
      }
    }

    if (p.bankroll < 5) continue;

    const style = p.botStyle || 'grinder';
    if (t.phase === 'comeout') {
      if (style === 'grinder') {
        if (!p.bets.pass) tryBet('pass', rng() < 0.5 ? 25 : 50);
      } else if (style === 'darkside') {
        if (!p.bets.dp) tryBet('dp', rng() < 0.5 ? 25 : 50);
      } else {
        if (E.onTable(p) < 20) {
          const choices = ['field', 'horn', 'anyCraps', 'ce', 'pass'];
          const amt = pick([5, 10, 15, 20], rng);
          tryBet(pick(choices, rng), amt);
        }
      }
    } else if (t.phase === 'point') {
      if (style === 'grinder') {
        if (p.bets.pass && !p.bets.passOdds) tryBet('passOdds', rng() < 0.5 ? 25 : 50);
        if (!p.bets.place6 && !p.bets.place8) {
          tryBet(t.point === 6 ? 'place8' : 'place6', 30);
        }
      } else if (style === 'darkside') {
        if (p.bets.dp && !p.bets.dpOdds) tryBet('dpOdds', rng() < 0.5 ? 30 : 50);
        if (rng() < 0.45) {
          const hardKey = rng() < 0.5 ? 'hard6' : 'hard8';
          if (!p.bets[hardKey]) tryBet(hardKey, pick([10, 15, 25], rng));
        }
      } else {
        if (E.onTable(p) < 20) {
          const choices = ['field', 'hard4', 'hard10', 'prop11', 'any7'];
          const amt = pick([5, 10, 15], rng);
          tryBet(pick(choices, rng), amt);
        }
      }
    }
  }

  return { placedCount, bailouts };
}

const CHATTER_LINES = {
  big_bet: [
    { emote: 'sweat', bubble: 'HE BOUGHT? DUMP IT', line: 'He went all in? Call the Bogdanoffs and dump it!' },
    { emote: 'hype', bubble: 'ZERO SURVIVAL IQ', line: 'Zero survival instinct, I respect it!' },
    { emote: 'sweat', bubble: 'MORTGAGE ON FELT', line: 'Bro just put the whole mortgage on the felt!' },
    { emote: 'hype', bubble: 'DEGEN HOURS!!', line: 'Certified three AM degenerate hours!' },
    { emote: 'laugh', bubble: 'WENDYS SHIFT SOON', line: 'Get your apron ready for the Wendys dumpster shift!' },
  ],
  waitress: [
    { emote: 'hype', bubble: 'TENDIES + SCOTCH!', line: 'Bring me tendies and a double scotch immediately!' },
    { emote: 'hype', bubble: 'COPIUM ON ROCKS!', line: 'One glass of pure copium on the rocks please!' },
    { emote: 'laugh', bubble: 'PUT ON HIS TAB!!', line: 'Put the whole bar on the shooter tab!' },
    { emote: 'hype', bubble: 'LIQUID COURAGE!', line: 'Time to make objectively worse financial decisions!' },
  ],
  human_join: [
    { emote: 'hype', bubble: '>BE ME >DONATE', line: 'Be me. Walk up to craps table. Donate entire paycheck.' },
    { emote: 'laugh', bubble: 'ANOTHER VICTIM!', line: 'Fresh exit liquidity just walked up to the rail!' },
    { emote: 'hype', bubble: 'WAGMI BROTHER!', line: 'We are all gonna make it, probably not, welcome!' },
    { emote: 'sweat', bubble: 'ABANDON HOPE!', line: 'Abandon all rent money, ye who enter here!' },
  ],
};

const HUMAN_EMOTE_REPLIES = {
  rage: [
    { emote: 'laugh', bubble: 'SEETHE + MALD!!', line: 'Seethe, cope, and mald harder!' },
    { emote: 'laugh', bubble: 'SKILL ISSUE!!', line: 'Sounds like a massive skill issue to me!' },
    { emote: 'laugh', bubble: 'MAGNETS IN FELT!', line: 'Yeah bro, totally magnets under the felt, pure copium!' },
    { emote: 'laugh', bubble: 'RATIO + BROKE!', line: 'Ratio plus L plus no chips!' },
  ],
  pray: [
    { emote: 'pray', bubble: 'CHECK EM DUBS!!', line: 'Check em! Witness these dubs!' },
    { emote: 'sweat', bubble: 'PURE COPIUM!!', line: 'Huffing industrial grade copium right now!' },
    { emote: 'laugh', bubble: 'NGMI BROTHER!', line: 'Praying to plastic cubes, not gonna make it!' },
  ],
  cry: [
    { emote: 'cry', bubble: 'ITS SO OVER!!', line: 'It is actually so over. Pack it up.' },
    { emote: 'laugh', bubble: 'BACK TO WENDYS!', line: 'Clocking in behind the Wendys dumpster tonight!' },
    { emote: 'laugh', bubble: 'WIFES BOYFRIEND!', line: 'Wait till your wifes boyfriend sees this balance!' },
    { emote: 'cry', bubble: 'LIQUIDATED!!', line: 'Spiritually and financially liquidated!' },
  ],
  hype: [
    { emote: 'hype', bubble: 'WE ARE SO BACK!', line: 'We are so back! Generational wealth incoming!' },
    { emote: 'hype', bubble: 'ABSOLUTE CINEMA!', line: 'Absolute cinema! Print the tendies!' },
    { emote: 'hype', bubble: 'TENDIES SECURED!', line: 'Crispy golden tendies secured!' },
  ],
  laugh: [
    { emote: 'rage', bubble: 'BRO IS COOKED!', line: 'Keep laughing, you are about to get cooked!' },
    { emote: 'rage', bubble: 'RENTOID ENERGY!', line: 'Peak rentoid energy right here!' },
    { emote: 'laugh', bubble: 'NEGATIVE IQ!!', line: 'Two brain cells fighting for third place!' },
  ],
  sweat: [
    { emote: 'sweat', bubble: 'BRO IS SWEATING!', line: 'Bro is sweating through his casino blazer!' },
    { emote: 'laugh', bubble: 'BOGGED INCOMING!', line: 'He is about to get Bogdanoffed!' },
    { emote: 'pray', bubble: 'HOLD THE BAGS!', line: 'Diamond hands on the Pass Line!' },
  ],
};

export function pickBotChatter(t, context = 'idle', extra = {}, rng = Math.random) {
  const bots = Object.values(t?.players || {}).filter((p) => p.isBot && p.connected);
  if (!bots.length) return null;

  const bot = pick(bots, rng);
  let choice;

  if (context === 'human_emote' && HUMAN_EMOTE_REPLIES[extra?.emote]) {
    choice = pick(HUMAN_EMOTE_REPLIES[extra.emote], rng);
  } else if (CHATTER_LINES[context]) {
    choice = pick(CHATTER_LINES[context], rng);
  } else {
    // Idle contextual banter
    const onTable = E.onTable(bot);
    if (bot.bankroll < E.REFILL_BELOW && onTable === 0) {
      choice = pick(
        [
          { emote: 'cry', bubble: '>BE ME >BROKE', line: 'Be me. Start with a thousand. Now wearing a paper bag.' },
          { emote: 'cry', bubble: 'SELLING KIDNEY', line: 'Anyone buying a slightly used kidney for fifty bucks?' },
          { emote: 'sweat', bubble: 'MY CREDIT SCORE', line: 'My credit score just dropped forty points watching this.' },
          { emote: 'cry', bubble: 'WENDYS APPLICATION', line: 'Filling out my Wendys application on the felt.' },
        ],
        rng,
      );
    } else if (t.phase === 'point') {
      if (bot.botStyle === 'darkside') {
        choice = pick(
          [
            { emote: 'laugh', bubble: 'DUMP IT SEVEN!', line: 'Call the Bogdanoffs! Drop a fat seven right now!' },
            { emote: 'laugh', bubble: 'SEVEN = CINEMA', line: 'A seven right now would be absolute cinema!' },
            { emote: 'sweat', bubble: 'NO POINT PLZ!!', line: 'Do not hit that point or I am cooked!' },
          ],
          rng,
        );
      } else {
        choice = pick(
          [
            { emote: 'pray', bubble: 'DO NOT BOG ME!', line: `Hit that ${t.point || 'point'}! Do not Bog me right now!` },
            { emote: 'sweat', bubble: 'COPIUM LEVELS MAX', line: 'Copium tanks at critical capacity!' },
            { emote: 'pray', bubble: 'NO WHAMMY PLZ!', line: 'Please dice, my landlord is texting me!' },
          ],
          rng,
        );
      }
    } else {
      choice = pick(
        [
          { emote: 'hype', bubble: 'CHECK EM ROLL!', line: 'Roll em! Check em! Let us see some dubs!' },
          { emote: 'hype', bubble: 'GENERATIONAL RUN', line: 'Calling it now, generational heater incoming!' },
          { emote: 'laugh', bubble: 'RIGGED BY GLOWIES', line: 'The pit boss definitely has magnets under this table!' },
          { emote: 'pray', bubble: 'BUY HIGH LOSE ALL', line: 'Buy high, bet drunk, lose everything. This is the way.' },
        ],
        rng,
      );
    }
  }

  return {
    playerId: bot.id,
    name: bot.name,
    emote: choice.emote,
    lineIdx: Math.floor(rng() * 8),
    customBubble: choice.bubble,
    customLine: choice.line,
  };
}

export function getBotChatterDelayMs(chaosLevel = 'unhinged', rng = Math.random) {
  if (chaosLevel === 'overdose') return Math.round(11000 + rng() * 7000);
  if (chaosLevel === 'mild' || chaosLevel === 'classic') return Math.round(20000 + rng() * 10000);
  return Math.round(14000 + rng() * 9000);
}
