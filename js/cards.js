'use strict';

// Cards and hand values
const value = (c) => (c.r === 'A' ? 11 : ['J', 'Q', 'K', '10'].includes(c.r) ? 10 : Number(c.r));
const hiLo = (c) =>
  value(c) >= 2 && value(c) <= 6 ? 1 : value(c) === 10 || value(c) === 11 ? -1 : 0;
const total = (cards) => {
  let n = cards.reduce((a, c) => a + value(c), 0),
    aces = cards.filter((c) => c.r === 'A').length;
  while (n > 21 && aces > 0) {
    n -= 10;
    aces--;
  }
  return { n, soft: aces > 0 };
};
const natural = (h) => !h.split && h.cards.length === 2 && total(h.cards).n === 21;
const pair = (cs) => cs.length === 2 && value(cs[0]) === value(cs[1]);
const showTotal = (cs) => {
  if (!cs.length) return '';
  let t = total(cs);
  return (t.soft ? 'Soft ' : '') + t.n;
};
const cardText = (cs) => cs.map((c) => c.r + c.s).join(' ');
const rankLabel = (u) => (u === 11 ? 'A' : String(u));

function validCard(c) {
  return c && RANKS.includes(c.r) && SUITS.includes(c.s);
}
const current = () => s.round?.hands[s.round.active];
