'use strict';

// House edge and player edge estimates
// House advantage in percentage points: total-dependent basic strategy, 3:2, no surrender, no resplit aces.
// Rows are 1–8 decks; columns H17/no DAS, H17/DAS, S17/no DAS, S17/DAS.
// Wizard of Odds: composition-dependent-benefit and rule-variations (linked in UI).
const RULE_EDGE_BASE = [
  [0.1881, 0.0438, -0.0026, -0.1442],
  [0.5365, 0.3911, 0.335, 0.1923],
  [0.6505, 0.5053, 0.4424, 0.3001],
  [0.7067, 0.5617, 0.4951, 0.353],
  [0.7404, 0.5957, 0.5268, 0.3849],
  [0.7629, 0.6184, 0.548, 0.4062],
  [0.779, 0.6346, 0.5631, 0.4214],
  [0.7911, 0.6468, 0.5744, 0.4329],
];

function rulesHouseEdge(decks, r) {
  const noDouble = r.double === 'none',
    noSplit = r.maxHands === 1,
    hasDAS = r.das || noDouble || noSplit;
  let e = RULE_EDGE_BASE[decks - 1][(r.soft17 === 'S17' ? 2 : 0) + (hasDAS ? 1 : 0)];
  // Payout-only difference: exact probability of a player natural that is not tied by dealer natural.
  const cards = 52 * decks,
    aces = 4 * decks,
    tens = 16 * decks;
  const paidNatural =
    ((2 * aces * tens) / (cards * (cards - 1))) *
    (1 - (2 * (aces - 1) * (tens - 1)) / ((cards - 2) * (cards - 3)));
  e += 100 * paidNatural * (r.payout === '6:5' ? 0.3 : r.payout === '1:1' ? 0.5 : 0);
  if (r.surrender) e -= 0.07;
  if (noDouble && noSplit) e += 1.91;
  else {
    if (noDouble) e += 1.48;
    else if (r.double === '9-11') e += 0.09;
    else if (r.double === '10-11') e += 0.18;
    if (noSplit) e += 0.57;
    else if (r.maxHands === 2) e += 0.1;
    else if (r.maxHands === 3) e += 0.01;
  }
  return e;
}

function estimatePlayerEdge(decks, r, tc = 0) {
  return -rulesHouseEdge(decks, r) + 0.5 * tc;
}

function edgeText(e) {
  if (e == null || !Number.isFinite(e)) return '—';
  if (Math.abs(e) < 0.05) return 'Near even (<0.1%)';
  return (e > 0 ? 'Player ~' : 'House ~') + Math.abs(e).toFixed(1) + '%';
}

function edgeColor(e) {
  return e == null || !Number.isFinite(e) || Math.abs(e) < 0.05
    ? ''
    : e > 0
      ? 'positive'
      : 'negative';
}

function edgeStat(label, e) {
  return (
    '<div class="edge-stat"><small>' +
    esc(label) +
    '</small><strong class="' +
    edgeColor(e) +
    '">' +
    esc(edgeText(e)) +
    '</strong></div>'
  );
}

function edgeReviewHTML(r, bet) {
  const before = r.betEvaluation?.trueCount,
    missed = r.decisions.length - r.correct;
  const played = Number.isFinite(before) ? estimatePlayerEdge(s.decks, r.rules, before) : null;
  const next = estimatePlayerEdge(s.decks, s.rules, bet.tc);
  return (
    '<div class="edge-box"><h4>Estimated edge</h4><div class="edge-grid">' +
    edgeStat('Rules only · played hand', estimatePlayerEdge(s.decks, r.rules)) +
    edgeStat('Before this round', played) +
    edgeStat(bet.due ? 'Next round · fresh shoe' : 'Next round · current shoe', next) +
    '</div><p class="edge-note">' +
    (played === null
      ? 'Pre-deal count unavailable for this older round. '
      : 'Before the deal: TC ' + fmtCount(Number(before.toFixed(2))) + '. ') +
    (bet.due
      ? 'Next shoe uses expected TC 0. '
      : 'Next round: TC ' + fmtCount(Number(bet.tc.toFixed(2))) + '. ') +
    'Estimate = rules-based player edge + 0.5 percentage points × true count. <a href="https://blackjackincolor.com/truecount2.htm" target="_blank" rel="noopener">Count model</a>.</p><p class="edge-note">' +
    (missed > 0
      ? missed +
        ' missed decision' +
        (missed === 1 ? '' : 's') +
        ' this round; the estimate does not price those mistakes. '
      : '') +
    'This is an approximation, not the exact EV of your cards or actual decisions. Rule effects are approximate; the count model is especially rough with unusual rules or extreme counts and may overstate edge without count-based deviations. Insurance, burn, penetration and practice-only peek differences are not separately modeled.</p></div>'
  );
}
