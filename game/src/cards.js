// The Ninth Lantern — deck definition and trick rules.
// Four suits, each a shape and a colour, ranks 1..9, plus two wild
// Ninth Lanterns that count as the trump suit at rank 10.

export const SUITS = [
  { id: 'ember', name: 'Ember', shape: 'flame', ink: '#ff7a3c', deep: '#7a2d10', pale: '#ffe3cf' },
  { id: 'tide', name: 'Tide', shape: 'drop', ink: '#3fa9d9', deep: '#144a66', pale: '#d8f0fb' },
  { id: 'thorn', name: 'Thorn', shape: 'leaf', ink: '#58c472', deep: '#1d5c30', pale: '#dcf6e2' },
  { id: 'moon', name: 'Moon', shape: 'crescent', ink: '#a678e8', deep: '#46257a', pale: '#ecdefc' },
];

export const suitById = (id) => SUITS.find((s) => s.id === id);

let serial = 0;
export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({ uid: serial++, suit: suit.id, rank, wild: false });
    }
  }
  deck.push({ uid: serial++, suit: 'lantern', rank: 10, wild: true });
  deck.push({ uid: serial++, suit: 'lantern', rank: 10, wild: true });
  return deck;
}

// Small deterministic generator so screenshot scenes and replays agree.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function shuffled(deck, rng) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const effectiveSuit = (card, trumpId) => (card.wild ? trumpId : card.suit);

// How hard a card fights inside one trick. Trump beats the led suit,
// the led suit beats everything else, rank settles the rest.
export function trickPower(card, ledSuit, trumpId, boons) {
  const suit = effectiveSuit(card, trumpId);
  let tier = 0;
  if (suit === ledSuit) tier = 100;
  if (suit === trumpId) tier = 200;
  let rank = card.rank;
  if (boons && boons.nineGlow && rank === 9 && suit === trumpId) rank += 1;
  return tier + rank;
}

// index 0 = leader's card, index 1 = follower's card; returns 0 or 1.
export function trickWinner(leadCard, followCard, trumpId, boons) {
  const led = effectiveSuit(leadCard, trumpId);
  const a = trickPower(leadCard, led, trumpId, boons);
  const b = trickPower(followCard, led, trumpId, boons);
  return b > a ? 1 : 0;
}

// Legal plays: follow the led suit if you hold it; a wild lantern may
// always be played (it becomes trump), and anything goes if void.
export function legalPlays(hand, ledSuit, trumpId) {
  if (!ledSuit) return hand.slice();
  const following = hand.filter((c) => effectiveSuit(c, trumpId) === ledSuit);
  if (following.length === 0) return hand.slice();
  const wilds = hand.filter((c) => c.wild && !following.includes(c));
  return following.concat(wilds);
}

export function sortHand(hand, trumpId) {
  const order = new Map(SUITS.map((s, i) => [s.id, i]));
  return hand.slice().sort((a, b) => {
    const sa = a.wild ? 9 : order.get(a.suit);
    const sb = b.wild ? 9 : order.get(b.suit);
    if (sa !== sb) return sa - sb;
    return a.rank - b.rank;
  });
}

// Rough strength of a hand, used for bid hints and the Keeper's brain.
export function handStrength(hand, trumpId) {
  let score = 0;
  for (const card of hand) {
    if (card.wild) score += 1.15;
    else if (card.suit === trumpId) score += 0.35 + card.rank / 14;
    else score += Math.max(0, (card.rank - 5)) / 9;
  }
  return score;
}

export const BOONS = [
  { id: 'extraSalvage', name: 'Second Wick', text: 'Gain +1 salvage every round.' },
  { id: 'exactBonus', name: 'True Measure', text: 'Exact bids score +2 extra.' },
  { id: 'nineGlow', name: 'Ninefold Glow', text: 'Your trump 9s fight as 10s.' },
  { id: 'peek', name: 'Keeper\u2019s Tell', text: 'See the Keeper\u2019s strongest card each round.' },
  { id: 'softMiss', name: 'Merciful Count', text: 'Missing your bid costs 1 less.' },
  { id: 'firstLead', name: 'Opening Flame', text: 'You lead the first trick of every round.' },
];
