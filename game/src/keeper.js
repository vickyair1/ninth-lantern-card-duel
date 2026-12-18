// The Keeper of the Ninth Lantern: readable, beatable, never random.
// Its intent is always on the table — the duel is about out-reading it.

import { effectiveSuit, handStrength, legalPlays, trickWinner } from './cards.js';

export function keeperBid(hand, trumpId, round) {
  const raw = handStrength(hand, trumpId);
  const swagger = round >= 3 ? 0.35 : 0; // it presses harder late
  return Math.max(0, Math.min(9, Math.round(raw + swagger - 0.4)));
}

// What the Keeper is trying to do right now, in plain words for the HUD.
export function keeperIntent(state) {
  const need = state.keeperBid - state.keeperTricks;
  const left = state.tricksLeft;
  if (need <= 0) return { mood: 'shedding', label: 'Keeper is shedding — it wants no more tricks' };
  if (need >= left) return { mood: 'hunting', label: 'Keeper must hunt — every trick matters now' };
  if (need >= left - 1) return { mood: 'hunting', label: 'Keeper is hunting tricks' };
  return { mood: 'measuring', label: 'Keeper is measuring — taking only what it bid' };
}

const byRank = (a, b) => a.rank - b.rank;

// Choose the Keeper's card. When following, it wins as cheaply as it can
// while it still needs tricks, and ducks under your card when it does not.
export function keeperPlay(state) {
  const { keeperHand, trumpId, ledCard, keeperBid: bid, keeperTricks, tricksLeft } = state;
  const need = bid - keeperTricks;
  const mustWin = need >= tricksLeft;
  const wantsWin = need > 0;

  if (!ledCard) {
    // Leading: hunt with a strong trump or high card, shed low off-suit.
    if (wantsWin) {
      const trumps = keeperHand.filter((c) => effectiveSuit(c, trumpId) === trumpId).sort(byRank);
      const high = keeperHand.filter((c) => !c.wild && c.rank >= 8).sort(byRank);
      if (mustWin && trumps.length) return trumps[trumps.length - 1];
      if (high.length) return high[0];
      if (trumps.length && need >= 2) return trumps[0];
      return keeperHand.slice().sort(byRank)[Math.floor(keeperHand.length / 2)];
    }
    const lowOff = keeperHand.filter((c) => effectiveSuit(c, trumpId) !== trumpId).sort(byRank);
    return (lowOff[0] || keeperHand.slice().sort(byRank)[0]);
  }

  const ledSuit = effectiveSuit(ledCard, trumpId);
  const legal = legalPlays(keeperHand, ledSuit, trumpId);
  const winners = legal.filter((c) => trickWinner(ledCard, c, trumpId, null) === 1).sort(byRank);
  const losers = legal.filter((c) => trickWinner(ledCard, c, trumpId, null) === 0).sort(byRank);

  if (mustWin && winners.length) return winners[0];
  if (wantsWin && winners.length) {
    // Spend a wild only when the trick is worth it or nothing else wins.
    const plain = winners.filter((c) => !c.wild);
    if (plain.length) return plain[0];
    if (ledCard.rank >= 7 || need >= tricksLeft - 1) return winners[0];
    return losers.length ? losers[losers.length - 1] : winners[0];
  }
  if (!wantsWin && losers.length) {
    // Duck with the highest card that still loses: burn strength safely.
    const safe = losers.filter((c) => !c.wild);
    return safe.length ? safe[safe.length - 1] : losers[0];
  }
  return legal.slice().sort(byRank)[0];
}
