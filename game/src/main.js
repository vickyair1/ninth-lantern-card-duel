// The Ninth Lantern — a trick-taking duel against the Keeper.
// Bid your tricks, read the Keeper's open hand and intent, salvage
// your mistakes, draft a boon each round, and reach 21 first.

import {
  SUITS, BOONS, buildDeck, makeRng, shuffled, effectiveSuit, legalPlays,
  sortHand, handStrength, trickWinner, suitById,
} from './cards.js';
import { keeperBid, keeperIntent, keeperPlay } from './keeper.js';
import {
  W, H, CARD_W, CARD_H, drawBackdrop, drawCardFace, drawCardBack,
  drawPanel, drawButton, text, suitGlyph, lanternGlyph, roundRect,
} from './art.js';
import { sfx, setMuted, isMuted } from './sound.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SIM = params.has('sim');
if (SHOT) document.body.classList.add('shot');

const TARGET = 21;
const HAND_SIZE = 9;

const G = {
  screen: 'title',
  rng: makeRng(Number(params.get('seed')) || (Date.now() % 2147483647)),
  round: 1,
  trumpId: 'ember',
  stock: [],
  playerHand: [],
  keeperHand: [],
  playerBid: null,
  keeperBid: null,
  playerTricks: 0,
  keeperTricks: 0,
  playerScore: 0,
  keeperScore: 0,
  leader: 'player',
  turn: 'player',
  trick: [],           // [{who, card, born}]
  salvage: 1,
  salvageMode: false,
  boons: [],
  boonChoices: [],
  message: '',
  subMessage: '',
  log: [],
  cursor: 0,
  hover: -1,
  mouse: { x: -99, y: -99 },
  buttons: [],
  particles: [],
  banner: null,
  keeperAt: 0,
  trickResolveAt: 0,
  lastRound: null,
  stats: { tricksWon: 0, exactBids: 0, rounds: 0, salvages: 0 },
  startedAt: performance.now(),
};

const hasBoon = (id) => G.boons.some((b) => b.id === id);
const tricksLeft = () => G.playerHand.length + (G.trick.length ? 1 : 0);
const ledCard = () => (G.trick.length ? G.trick[0].card : null);

function say(message, sub = '') {
  G.message = message;
  G.subMessage = sub;
}

function logLine(line) {
  G.log.unshift(line);
  G.log = G.log.slice(0, 5);
}

function burst(x, y, colour, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0, ttl: 0.7 + Math.random() * 0.7, colour, r: 1.6 + Math.random() * 2.6,
    });
  }
}

function newMatch() {
  G.round = 1;
  G.playerScore = 0;
  G.keeperScore = 0;
  G.boons = [];
  G.log = [];
  G.stats = { tricksWon: 0, exactBids: 0, rounds: 0, salvages: 0 };
  startRound();
}

function startRound() {
  G.trumpId = SUITS[(G.round - 1) % SUITS.length].id;
  const deck = shuffled(buildDeck(), G.rng);
  G.playerHand = sortHand(deck.slice(0, HAND_SIZE), G.trumpId);
  G.keeperHand = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2), G.trumpId);
  G.stock = deck.slice(HAND_SIZE * 2);
  G.playerBid = null;
  G.keeperBid = keeperBid(G.keeperHand, G.trumpId, G.round);
  G.playerTricks = 0;
  G.keeperTricks = 0;
  G.trick = [];
  G.salvage = 1 + (hasBoon('extraSalvage') ? 1 : 0);
  G.salvageMode = false;
  G.leader = hasBoon('firstLead') || G.round % 2 === 1 ? 'player' : 'keeper';
  G.turn = G.leader;
  G.cursor = 0;
  G.screen = 'bid';
  const trump = suitById(G.trumpId);
  say(`Round ${G.round} — ${trump.name} is trump`,
    `The Keeper bids ${G.keeperBid}. Name your tricks.`);
  logLine(`Round ${G.round}: ${trump.name} trump, Keeper bids ${G.keeperBid}.`);
  sfx.deal();
}

function placeBid(bid) {
  G.playerBid = bid;
  G.screen = 'play';
  sfx.bid();
  logLine(`You bid ${bid}; ${G.leader === 'player' ? 'you lead' : 'Keeper leads'}.`);
  say(bid === G.keeperBid ? 'Matched bids — someone leaves disappointed.' : 'The lanterns lean in.',
    G.leader === 'player' ? 'Lead any card.' : 'The Keeper leads.');
  if (G.turn === 'keeper') G.keeperAt = performance.now() + 800;
}

function removeFrom(hand, card) {
  const i = hand.findIndex((c) => c.uid === card.uid);
  if (i >= 0) hand.splice(i, 1);
}

function playCard(who, card) {
  removeFrom(who === 'player' ? G.playerHand : G.keeperHand, card);
  G.trick.push({ who, card, born: performance.now() });
  sfx.play();
  if (G.trick.length === 2) {
    G.trickResolveAt = performance.now() + 950;
    G.turn = 'resolving';
  } else {
    G.turn = who === 'player' ? 'keeper' : 'player';
    if (G.turn === 'keeper') G.keeperAt = performance.now() + 700;
  }
}

function playerPlay(index) {
  if (G.screen !== 'play' || G.turn !== 'player') return;
  const card = G.playerHand[index];
  if (!card) return;
  if (G.salvageMode) { doSalvage(card); return; }
  const led = ledCard();
  const legal = legalPlays(G.playerHand, led ? effectiveSuit(led, G.trumpId) : null, G.trumpId);
  if (!legal.includes(card)) {
    sfx.deny();
    say('You must follow suit.', 'A wild Ninth Lantern may always be played.');
    return;
  }
  playCard('player', card);
}

function doSalvage(card) {
  if (G.salvage <= 0 || G.stock.length === 0) return;
  removeFrom(G.playerHand, card);
  const drawn = G.stock.pop();
  G.playerHand = sortHand(G.playerHand.concat(drawn), G.trumpId);
  G.salvage -= 1;
  G.salvageMode = false;
  G.stats.salvages += 1;
  sfx.salvage();
  burst(W / 2, 560, '#ffd98a', 18);
  logLine(`Salvaged a card; drew ${drawn.wild ? 'a Ninth Lantern!' : `${suitById(drawn.suit).name} ${drawn.rank}`}.`);
  say('Salvaged.', 'The discard burns; a fresh card takes its place.');
}

function resolveTrick() {
  const [first, second] = G.trick;
  const winnerIdx = trickWinner(first.card, second.card, G.trumpId,
    hasBoon('nineGlow') ? { nineGlow: true } : null);
  const winner = G.trick[winnerIdx].who;
  if (winner === 'player') {
    G.playerTricks += 1;
    G.stats.tricksWon += 1;
    sfx.trickWin();
    burst(W / 2, 392, '#ffcf7a', 30);
    say('Trick yours.', `${G.playerTricks} of ${G.playerBid} bid tricks taken.`);
  } else {
    G.keeperTricks += 1;
    sfx.trickLose();
    burst(W / 2, 392, '#8fa3e8', 18);
    say('The Keeper takes it.', `Keeper has ${G.keeperTricks} of ${G.keeperBid}.`);
  }
  logLine(`${winner === 'player' ? 'You win' : 'Keeper wins'} the trick (${first.card.rank} vs ${second.card.rank}).`);
  G.trick = [];
  G.leader = winner;
  G.turn = winner;
  G.cursor = 0;
  if (G.playerHand.length === 0) { endRound(); return; }
  if (G.turn === 'keeper') G.keeperAt = performance.now() + 750;
}

function roundPoints(bid, tricks, isPlayer) {
  const diff = Math.abs(bid - tricks);
  if (diff === 0) {
    let pts = 3 + bid;
    if (isPlayer && hasBoon('exactBonus')) pts += 2;
    return { pts, exact: true };
  }
  const mercy = isPlayer && hasBoon('softMiss') ? 1 : 0;
  return { pts: Math.max(0, tricks - diff + mercy), exact: false };
}

function endRound() {
  const mine = roundPoints(G.playerBid, G.playerTricks, true);
  const theirs = roundPoints(G.keeperBid, G.keeperTricks, false);
  G.playerScore += mine.pts;
  G.keeperScore += theirs.pts;
  G.stats.rounds += 1;
  if (mine.exact) G.stats.exactBids += 1;
  G.lastRound = { mine, theirs };
  logLine(`Round ${G.round}: you +${mine.pts}, Keeper +${theirs.pts}.`);

  const someoneHome = G.playerScore >= TARGET || G.keeperScore >= TARGET;
  if (someoneHome && G.playerScore !== G.keeperScore) {
    G.screen = G.playerScore > G.keeperScore ? 'victory' : 'defeat';
    if (G.screen === 'victory') { sfx.victory(); burst(W / 2, 300, '#ffd98a', 90); }
    else sfx.defeat();
    return;
  }
  const pool = BOONS.filter((b) => !hasBoon(b.id));
  G.boonChoices = shuffled(pool, G.rng).slice(0, 3);
  G.screen = G.boonChoices.length ? 'boon' : 'bid';
  if (!G.boonChoices.length) { G.round += 1; startRound(); }
}

function takeBoon(boon) {
  G.boons.push(boon);
  sfx.boon();
  logLine(`Boon drafted: ${boon.name}.`);
  G.round += 1;
  startRound();
}

// ---------- layout helpers ----------
function handSlots(count, cardW, centreX) {
  const gap = count > 1 ? Math.min(cardW + 14, 760 / (count - 1)) : 0;
  const total = gap * (count - 1);
  return Array.from({ length: count }, (_, i) => centreX - total / 2 + i * gap - cardW / 2);
}

function addButton(x, y, w, h, label, id, opts = {}) {
  const hot = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  drawButton(ctx, x, y, w, h, label, { ...opts, hot: hot || opts.hot });
  G.buttons.push({ x, y, w, h, id });
}

function pips(cx, y, won, bid) {
  for (let i = 0; i < Math.max(bid, won, 1); i++) {
    ctx.beginPath();
    ctx.arc(cx + (i - (Math.max(bid, won, 1) - 1) / 2) * 17, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? '#ffcf7a' : 'rgba(246,231,195,0.25)';
    ctx.fill();
    ctx.strokeStyle = i < bid ? '#c9a24d' : 'rgba(201,162,77,0.3)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function scorePlate(x, y, name, score, bid, tricks, accent) {
  drawPanel(ctx, x, y, 196, 118);
  text(ctx, name, x + 98, y + 24, 16, accent, 'center', '700');
  text(ctx, String(score), x + 98, y + 58, 40, '#fff6dd', 'center', '700');
  text(ctx, `first to ${TARGET}`, x + 98, y + 84, 12.5, '#aab2d8', 'center', '400', 'italic');
  if (bid !== null && bid !== undefined) {
    text(ctx, `bid ${bid} · tricks ${tricks}`, x + 98, y + 102, 13.5, '#f4d98c');
  }
}

function drawTable(time) {
  drawBackdrop(ctx, time, G.screen);
  const trump = suitById(G.trumpId);

  // Keeper: open hand across the top, readable on purpose.
  text(ctx, 'KEEPER — OPEN HAND', 300, 166, 14, '#cdd6ff', 'center', '700');
  const kw = 62; const kh = 89;
  const kxs = handSlots(G.keeperHand.length, kw, W / 2);
  const peek = hasBoon('peek') && G.keeperHand.length
    ? G.keeperHand.reduce((a, b) => (b.rank > a.rank ? b : a)) : null;
  G.keeperHand.forEach((card, i) => {
    drawCardFace(ctx, card, kxs[i], 122, {
      w: kw, h: kh, angle: (i - (G.keeperHand.length - 1) / 2) * 0.018,
      glow: peek === card,
      trumpMark: effectiveSuit(card, G.trumpId) === G.trumpId,
    });
  });
  if (peek) text(ctx, 'strongest card marked', W / 2, 226, 12, '#ffd98a', 'center', '400', 'italic');

  // Trick ring in the middle.
  if (G.trick.length === 0 && G.screen === 'play') {
    text(ctx, G.turn === 'player' ? 'your lead' : 'Keeper to lead', W / 2, 392, 17, 'rgba(246,231,195,0.65)', 'center', '400', 'italic');
  }
  G.trick.forEach((play, i) => {
    const age = Math.min(1, (performance.now() - play.born) / 320);
    const ease = 1 - Math.pow(1 - age, 3);
    const fromY = play.who === 'player' ? 560 : 150;
    const toX = W / 2 + (i === 0 ? -118 : 22);
    const toY = 322;
    const x = toX;
    const y = fromY + (toY - fromY) * ease;
    drawCardFace(ctx, play.card, x, y, {
      angle: i === 0 ? -0.05 : 0.06, glow: i === 1,
      trumpMark: effectiveSuit(play.card, G.trumpId) === G.trumpId,
    });
    text(ctx, play.who === 'player' ? 'you' : 'Keeper', x + CARD_W / 2, toY + CARD_H + 18, 14, '#f6e7c3', 'center', '700');
  });

  // Stock + salvage pile at the left of the ring.
  if (G.stock.length) {
    drawCardBack(ctx, 300, 330, { w: 62, h: 89, angle: -0.06 });
    text(ctx, `stock ${G.stock.length}`, 331, 436, 13, '#cdd6ff');
  }

  scorePlate(26, 238, 'YOU', G.playerScore, G.playerBid, G.playerTricks, '#ffd98a');
  scorePlate(W - 222, 238, 'KEEPER', G.keeperScore, G.keeperBid, G.keeperTricks, '#aebaf2');
  if (G.playerBid !== null) pips(124, 372, G.playerTricks, G.playerBid);
  if (G.keeperBid !== null) pips(W - 124, 372, G.keeperTricks, G.keeperBid);

  // Trump banner + intent, centre-top of the felt.
  drawPanel(ctx, W / 2 - 300, 238, 600, 52);
  suitGlyph(ctx, trump.shape, W / 2 - 268, 264, 15, trump.ink);
  text(ctx, `Round ${G.round} · ${trump.name} trump`, W / 2 - 248, 264, 18, '#fff6dd', 'left', '700');
  if (G.screen === 'play' || G.screen === 'bid') {
    const intent = keeperIntent({
      keeperBid: G.keeperBid ?? 0, keeperTricks: G.keeperTricks, tricksLeft: tricksLeft(),
    });
    text(ctx, intent.label, W / 2 + 282, 264, 14.5, '#ffd98a', 'right', '400', 'italic');
  }

  // Message line.
  text(ctx, G.message, W / 2, 500, 21, '#fff6dd', 'center', '700');
  if (G.subMessage) text(ctx, G.subMessage, W / 2, 526, 15, '#cdd6ff', 'center', '400', 'italic');

  // Player hand.
  const led = ledCard();
  const legal = G.screen === 'play' && G.turn === 'player'
    ? legalPlays(G.playerHand, led ? effectiveSuit(led, G.trumpId) : null, G.trumpId)
    : G.playerHand;
  const xs = handSlots(G.playerHand.length, CARD_W, W / 2);
  G.playerSlots = xs;
  G.playerHand.forEach((card, i) => {
    const usable = legal.includes(card);
    const lift = (i === G.hover || i === G.cursor) && G.turn === 'player' ? 22 : 0;
    drawCardFace(ctx, card, xs[i], 548, {
      lift, dim: G.screen === 'play' && G.turn === 'player' && !usable && !G.salvageMode,
      glow: G.salvageMode || (lift > 0 && usable),
      angle: (i - (G.playerHand.length - 1) / 2) * 0.012,
      trumpMark: effectiveSuit(card, G.trumpId) === G.trumpId,
    });
  });
  text(ctx, 'YOUR HAND — click a card, or ← → + Enter', W / 2, 704, 12.5, 'rgba(205,214,255,0.75)');

  // Salvage + boons, bottom corners.
  if (G.screen === 'play') {
    addButton(26, 470, 196, 44,
      G.salvageMode ? 'pick a card to burn' : `Salvage × ${G.salvage}  [S]`, 'salvage',
      { disabled: G.salvage <= 0 || G.turn !== 'player', font: 16 });
  }
  if (G.boons.length) {
    drawPanel(ctx, W - 222, 396, 196, 34 + G.boons.length * 24);
    text(ctx, 'YOUR BOONS', W - 124, 416, 13, '#ffd98a', 'center', '700');
    G.boons.forEach((b, i) => text(ctx, b.name, W - 124, 442 + i * 24, 14.5, '#f6e7c3'));
  }
  // Recent log, left under the score.
  G.log.slice(0, 3).forEach((line, i) => {
    text(ctx, line, 26, 404 + i * 21, 12.5, 'rgba(205,214,255,0.8)', 'left');
  });
}

function drawTitle(time) {
  drawBackdrop(ctx, time, 'title');
  drawPanel(ctx, W / 2 - 430, 128, 860, 452);
  lanternGlyph(ctx, W / 2, 196, 34, true);
  text(ctx, 'THE NINTH LANTERN', W / 2, 258, 54, '#fff2cf', 'center', '700');
  text(ctx, 'a trick-taking duel against the Keeper', W / 2, 296, 19, '#cdd6ff', 'center', '400', 'italic');
  const rules = [
    'Nine cards each. Four suits — Ember, Tide, Thorn, Moon — ranks 1 to 9,',
    'plus two wild Ninth Lanterns that fight as trump 10. Trump rotates each round.',
    'The Keeper plays open-handed and bids first: read its hand, read its intent,',
    'then name exactly how many tricks you will take. Exact bids pay 3 + bid;',
    'miss and you keep only what the count allows. Salvage burns a card for a',
    'fresh draw, and between rounds you draft a boon. First to 21 lanterns wins.',
  ];
  rules.forEach((line, i) => text(ctx, line, W / 2, 336 + i * 25, 16.5, '#e9e2cb'));
  // a fan of the four suits + the lantern
  const demo = [
    { suit: 'ember', rank: 9, wild: false }, { suit: 'tide', rank: 7, wild: false },
    { suit: 'lantern', rank: 10, wild: true },
    { suit: 'thorn', rank: 8, wild: false }, { suit: 'moon', rank: 6, wild: false },
  ];
  demo.forEach((card, i) => {
    drawCardFace(ctx, card, W / 2 - 190 + i * 84, 492, { w: 68, h: 98, angle: (i - 2) * 0.07 });
  });
  addButton(W / 2 - 150, 606, 300, 54, 'Light the lanterns  [Enter]', 'start', { primary: true, font: 20 });
  text(ctx, 'mouse or keyboard · M sound · follow suit if you can', W / 2, 686, 13.5, 'rgba(205,214,255,0.8)');
}

function drawBid(time) {
  drawTable(time);
  drawPanel(ctx, W / 2 - 360, 300, 720, 196, 'Name your tricks');
  const hint = Math.round(handStrength(G.playerHand, G.trumpId));
  text(ctx, `Keeper has bid ${G.keeperBid} of 9. Your hand smells like ${hint}. Exact bid pays 3 + bid.`,
    W / 2, 356, 16.5, '#e9e2cb');
  for (let bid = 0; bid <= 9; bid++) {
    addButton(W / 2 - 330 + bid * 68, 388, 58, 52, String(bid), `bid:${bid}`,
      { primary: bid === hint, font: 22 });
  }
  text(ctx, 'keys 0–9 work too — underbid and the Keeper feasts, overbid and the count bites',
    W / 2, 468, 13.5, '#aab2d8', 'center', '400', 'italic');
}

function drawBoon(time) {
  drawTable(time);
  const { mine, theirs } = G.lastRound;
  drawPanel(ctx, W / 2 - 470, 252, 940, 268,
    `Round ${G.round} counted — you +${mine.pts}${mine.exact ? ' (exact!)' : ''}, Keeper +${theirs.pts}${theirs.exact ? ' (exact)' : ''}`);
  text(ctx, `Score ${G.playerScore} — ${G.keeperScore}. Draft one boon for the rounds ahead.`,
    W / 2, 322, 16.5, '#e9e2cb');
  G.boonChoices.forEach((boon, i) => {
    const x = W / 2 - 430 + i * 300;
    const hot = G.mouse.x >= x && G.mouse.x <= x + 280 && G.mouse.y >= 348 && G.mouse.y <= 478;
    drawPanel(ctx, x, 348, 280, 130);
    lanternGlyph(ctx, x + 140, 384, 16, hot);
    text(ctx, boon.name, x + 140, 420, 20, '#ffd98a', 'center', '700');
    // wrap the boon text by hand-width
    const words = boon.text.split(' ');
    let line = ''; let ly = 448;
    for (const word of words) {
      if ((line + word).length > 30) { text(ctx, line.trim(), x + 140, ly, 14.5, '#e9e2cb'); ly += 20; line = ''; }
      line += `${word} `;
    }
    if (line.trim()) text(ctx, line.trim(), x + 140, ly, 14.5, '#e9e2cb');
    G.buttons.push({ x, y: 348, w: 280, h: 130, id: `boon:${i}` });
  });
}

function drawEnd(time, won) {
  drawBackdrop(ctx, time, won ? 'victory' : 'defeat');
  // both final hands stay on the felt behind the verdict
  const kw = 62; const kh = 89;
  handSlots(G.keeperHand.length || 5, kw, W / 2).forEach((x, i) => {
    const card = G.keeperHand[i];
    if (card) drawCardFace(ctx, card, x, 122, { w: kw, h: kh });
    else drawCardBack(ctx, x, 122, { w: kw, h: kh });
  });
  handSlots(G.playerHand.length || 5, CARD_W, W / 2).forEach((x, i) => {
    const card = G.playerHand[i];
    if (card) drawCardFace(ctx, card, x, 556, {});
    else drawCardBack(ctx, x, 556, {});
  });
  drawPanel(ctx, W / 2 - 400, 232, 800, 300);
  lanternGlyph(ctx, W / 2, 292, won ? 30 : 20, won);
  text(ctx, won ? 'THE NINTH LANTERN IS YOURS' : 'THE KEEPER KEEPS THE FLAME',
    W / 2, 350, 38, won ? '#fff2cf' : '#cdd6ff', 'center', '700');
  text(ctx, won
    ? 'You read the open hand, named your tricks true, and out-counted the Keeper.'
    : 'The lanterns dim one by one. The Keeper bows — it expects you back.',
  W / 2, 390, 16.5, '#e9e2cb', 'center', '400', 'italic');
  text(ctx, `Final score  ${G.playerScore} — ${G.keeperScore}   ·   rounds ${G.stats.rounds}   ·   tricks won ${G.stats.tricksWon}   ·   exact bids ${G.stats.exactBids}   ·   salvages ${G.stats.salvages}`,
    W / 2, 430, 16, '#ffd98a');
  if (G.boons.length) {
    text(ctx, `Boons drafted: ${G.boons.map((b) => b.name).join(' · ')}`, W / 2, 460, 14.5, '#cdd6ff');
  }
  addButton(W / 2 - 150, 482, 300, 50, won ? 'Duel again  [R]' : 'Challenge again  [R]', 'restart',
    { primary: true, font: 19 });
}

function frame(now) {
  const time = now / 1000;
  G.buttons = [];

  if (G.screen === 'play') {
    if (G.turn === 'keeper' && now >= G.keeperAt) {
      const card = keeperPlay({
        keeperHand: G.keeperHand, trumpId: G.trumpId, ledCard: ledCard(),
        keeperBid: G.keeperBid, keeperTricks: G.keeperTricks, tricksLeft: tricksLeft(),
      });
      playCard('keeper', card);
    }
    if (G.turn === 'resolving' && now >= G.trickResolveAt) resolveTrick();
  }

  ctx.clearRect(0, 0, W, H);
  if (G.screen === 'title') drawTitle(time);
  else if (G.screen === 'bid') drawBid(time);
  else if (G.screen === 'boon') drawBoon(time);
  else if (G.screen === 'victory') drawEnd(time, true);
  else if (G.screen === 'defeat') drawEnd(time, false);
  else drawTable(time);

  // embers
  G.particles = G.particles.filter((p) => p.life < p.ttl);
  for (const p of G.particles) {
    p.life += 1 / 60;
    p.x += p.vx / 60; p.y += p.vy / 60; p.vy -= 26 / 60;
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

// ---------- input ----------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  G.mouse = canvasPos(event);
  G.hover = -1;
  if (G.screen === 'play' && G.playerSlots) {
    G.playerSlots.forEach((x, i) => {
      if (G.mouse.x >= x && G.mouse.x <= x + CARD_W && G.mouse.y >= 534 && G.mouse.y <= 694) {
        G.hover = i; G.cursor = i;
      }
    });
  }
});

canvas.addEventListener('click', (event) => {
  const pos = canvasPos(event);
  for (const b of G.buttons) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      handleAction(b.id);
      return;
    }
  }
  if (G.screen === 'play' && G.turn === 'player' && G.playerSlots) {
    for (let i = G.playerSlots.length - 1; i >= 0; i--) {
      const x = G.playerSlots[i];
      if (pos.x >= x && pos.x <= x + CARD_W && pos.y >= 534 && pos.y <= 694) {
        playerPlay(i);
        return;
      }
    }
  }
});

function handleAction(id) {
  if (id === 'start' || id === 'restart') { newMatch(); return; }
  if (id.startsWith('bid:')) { placeBid(Number(id.slice(4))); return; }
  if (id.startsWith('boon:')) { takeBoon(G.boonChoices[Number(id.slice(5))]); return; }
  if (id === 'salvage' && G.turn === 'player' && G.salvage > 0) {
    G.salvageMode = !G.salvageMode;
    say(G.salvageMode ? 'Salvage: pick a card to burn.' : 'Salvage held.',
      G.salvageMode ? 'It is replaced from the stock.' : '');
    sfx.flip();
  }
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if (G.screen === 'title' && (key === 'Enter' || key === ' ')) { newMatch(); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && (key === 'r' || key === 'R' || key === 'Enter')) {
    newMatch(); return;
  }
  if (G.screen === 'bid' && /^[0-9]$/.test(key)) { placeBid(Number(key)); return; }
  if (G.screen === 'boon' && ['1', '2', '3'].includes(key)) {
    const choice = G.boonChoices[Number(key) - 1];
    if (choice) takeBoon(choice);
    return;
  }
  if (G.screen !== 'play') return;
  if (key === 'ArrowLeft') G.cursor = Math.max(0, G.cursor - 1);
  else if (key === 'ArrowRight') G.cursor = Math.min(G.playerHand.length - 1, G.cursor + 1);
  else if (key === 'Enter' || key === ' ') playerPlay(G.cursor);
  else if (key === 's' || key === 'S') handleAction('salvage');
});

// ---------- staged scenes for screenshots + a headless self-play ----------
function stageShot(kind) {
  G.rng = makeRng(20261218);
  if (kind === 'title') { G.screen = 'title'; return; }
  newMatch();
  // Round 2, Tide trump, a trick already led by the Keeper.
  G.round = 2;
  G.trumpId = 'tide';
  G.playerScore = 9; G.keeperScore = 7;
  G.boons = [BOONS[1], BOONS[3]];
  const deck = shuffled(buildDeck(), G.rng);
  G.playerHand = sortHand(deck.slice(0, 6), G.trumpId);
  G.keeperHand = sortHand(deck.slice(9, 15), G.trumpId);
  G.stock = deck.slice(18);
  G.playerBid = 4; G.keeperBid = 5;
  G.playerTricks = 2; G.keeperTricks = 3;
  G.salvage = 1;
  G.screen = 'play';
  G.leader = 'keeper'; G.turn = 'player';
  const led = G.keeperHand.find((c) => c.suit === 'tide') || G.keeperHand[0];
  removeFrom(G.keeperHand, led);
  G.trick = [{ who: 'keeper', card: led, born: performance.now() - 1000 }];
  say('The Keeper leads — follow suit, trump in, or let it go.',
    'You need 2 of the last 4 tricks for your exact bid.');
  G.log = ['Round 2: Tide trump, Keeper bids 5.', 'You bid 4; Keeper leads.', 'Keeper wins the trick (8 vs 3).'];
  if (kind === 'victory' || kind === 'defeat') {
    G.trick = [];
    G.stats = { tricksWon: 17, exactBids: 3, rounds: 4, salvages: 2 };
    if (kind === 'victory') { G.playerScore = 23; G.keeperScore = 14; G.screen = 'victory'; }
    else { G.playerScore = 12; G.keeperScore = 22; G.screen = 'defeat'; }
  }
}

function selfPlay() {
  // Heuristic stand-in for the player: bid the hand, win cheap, duck late.
  let guard = 0;
  newMatch();
  while (G.screen !== 'victory' && G.screen !== 'defeat' && guard++ < 4000) {
    if (G.screen === 'bid') {
      placeBid(Math.max(0, Math.min(9, Math.round(handStrength(G.playerHand, G.trumpId)))));
    } else if (G.screen === 'boon') {
      takeBoon(G.boonChoices[0]);
    } else if (G.screen === 'play') {
      if (G.turn === 'keeper') {
        playCard('keeper', keeperPlay({
          keeperHand: G.keeperHand, trumpId: G.trumpId, ledCard: ledCard(),
          keeperBid: G.keeperBid, keeperTricks: G.keeperTricks, tricksLeft: tricksLeft(),
        }));
      } else if (G.turn === 'resolving') {
        resolveTrick();
      } else {
        const led = ledCard();
        const legal = legalPlays(G.playerHand, led ? effectiveSuit(led, G.trumpId) : null, G.trumpId);
        const need = G.playerBid - G.playerTricks;
        let choice = legal.slice().sort((a, b) => a.rank - b.rank)[0];
        if (led && need > 0) {
          const winners = legal.filter((c) => trickWinner(led, c, G.trumpId, null) === 1)
            .sort((a, b) => a.rank - b.rank);
          if (winners.length) choice = winners[0];
        } else if (!led && need > 0) {
          choice = legal.slice().sort((a, b) => b.rank - a.rank)[0];
        }
        playCard('player', choice);
      }
    }
  }
  const result = `${G.screen} ${G.playerScore}-${G.keeperScore} rounds=${G.stats.rounds} guard=${guard}`;
  document.title = `SIM ${result}`;
  window.__simResult = result;
}

if (SIM) selfPlay();
else if (SHOT) stageShot(SHOT);

window.__lantern = G;
requestAnimationFrame(frame);
