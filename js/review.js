'use strict';

// Round review

function closeReview() {
  $('reviewDetails').open = false;
  $('reviewToggle').textContent = 'Show round review (R)';
}

function actionName(d, a) {
  if (d.even) return a === 'I' ? 'Take even money' : 'Decline even money';
  return ACTIONS[a] || '?';
}

function betSizingHTML(r) {
  const e = r.betEvaluation;
  if (!e)
    return '<div class="mini bet-label">Bet sizing not available for this older round.</div>';
  const match = r.bet === e.target,
    affordable = e.target <= r.bankBefore,
    verdict = match
      ? 'Matches practice ramp'
      : !affordable
        ? 'Target exceeds virtual bankroll'
        : r.bet < e.target
          ? 'Below practice ramp'
          : 'Above practice ramp';
  return (
    '<div class="bet-assessment"><div class="mini">Your bet this round</div><strong class="' +
    (match ? 'positive' : affordable ? 'negative' : '') +
    '">' +
    esc(verdict) +
    '</strong><div class="bet-compare"><div><small>Actual</small><b>' +
    money(r.bet) +
    '</b></div><div><small>Ramp target</small><b>' +
    money(e.target) +
    '</b></div></div><div class="count-tip">Before the deal: TC ' +
    fmtCount(Number(e.trueCount.toFixed(2))) +
    ' · ' +
    e.units +
    ' × ' +
    money(e.min) +
    ' table minimum. ' +
    (!affordable
      ? 'The target was not affordable; this is not counted as a bet-sizing mistake.'
      : 'Compared with your chosen practice ramp, not a risk-adjusted wager.') +
    '</div></div>'
  );
}

function renderReview() {
  if (shuffleAnimation) {
    $('reviewBody').innerHTML =
      '<p class="mini">Wait until the shuffle finishes to open the round review.</p>';
    return;
  }
  if (dealAnimation) {
    $('reviewBody').innerHTML =
      '<p class="mini">Wait until all cards are revealed to open the round review.</p>';
    return;
  }
  $('reviewToggle').textContent = $('reviewDetails').open
    ? 'Hide round review (R)'
    : 'Show round review (R)';
  const r = s.round;
  if (!r || r.phase !== 'review') {
    $('reviewBody').innerHTML =
      '<div class="empty"><b aria-hidden="true">♣</b>' +
      (r
        ? s.countingEnabled
          ? 'Finish the round to reveal strategy feedback and the Hi-Lo count.'
          : 'Finish the round to reveal strategy feedback.'
        : 'Deal a round to see a breakdown of your decisions.') +
      '</div>';
    return;
  }
  if ($('reviewDetails').open) recordCountCheck();
  const n = r.decisions.length,
    c = r.correct,
    perfect = n > 0 && c === n;
  let html =
    '<h3 class="review-section-title">Decision analysis</h3>' +
    (automaticBlackjackEnd(r)
      ? '<p class="mini">' + esc(automaticBlackjackEnd(r).detail) + '</p>'
      : '') +
    '<div class="verdict ' +
    (!n ? 'neutral' : perfect ? '' : 'bad') +
    '"><strong class="' +
    (!n ? '' : perfect ? 'positive' : 'negative') +
    '">' +
    (!n
      ? 'No decision required'
      : perfect
        ? 'Optimal play'
        : 'Strategy mistake' + (n - c === 1 ? '' : 's')) +
    '</strong>' +
    (!n
      ? 'This round had no player choice.'
      : c + ' of ' + n + ' choices matched basic strategy.') +
    '</div><div class="review-result">Round P&amp;L <b class="' +
    color(r.net) +
    '">' +
    signed(r.net) +
    '</b>' +
    (r.insurance ? ' · Insurance ' + signed(r.insuranceNet) : '') +
    '</div>';
  html +=
    '<div class="timing-row"><div class="timing-pill"><small>Round play time</small><strong>' +
    formatTimed(r.timing?.playMs, r.timing?.partial) +
    '</strong></div>' +
    (s.countingEnabled
      ? '<div class="timing-pill"><small>Time to first review</small><strong>' +
        formatTimed(
          r.timing?.checked ? r.timing.playMs + r.timing.checkMs : null,
          r.timing?.partial,
        ) +
        '</strong></div>'
      : '') +
    '</div>';
  html +=
    '<div class="mini review-rule-note">' +
    esc(ruleLabel(r.rules)) +
    (r.deferredPeek ? ' · Deferred peek (practice)' : '') +
    '</div>';
  for (const [i, d] of r.decisions.entries()) {
    const ok = d.chosen === d.best;
    html +=
      '<div class="decision"><div class="headline"><span class="check ' +
      (!ok ? 'err' : '') +
      '">' +
      (ok ? '✓' : '×') +
      '</span><b>' +
      esc(d.label) +
      '</b></div><div>You chose <b>' +
      esc(actionName(d, d.chosen)) +
      '</b>' +
      (ok ? '' : ' · Correct: <b class="positive">' + esc(actionName(d, d.best)) + '</b>') +
      '</div><p>' +
      esc(d.reason) +
      '</p></div>';
  }
  if (s.countingEnabled) {
    const bet = practiceBet(r);
    html +=
      '<hr class="review-divider"><h3 class="review-section-title">Count &amp; suggested bet</h3><div class="count-grid"><div class="count-stat"><small>Hi-Lo running</small><strong>' +
      fmtCount(r.running) +
      '</strong></div><div class="count-stat"><small>True count</small><strong>' +
      fmtCount(Number(r.trueCount.toFixed(1))) +
      '</strong></div></div><div class="count-caption">Shoe ' +
      r.shoeNo +
      ' · ' +
      r.remaining.toFixed(2) +
      ' decks remaining · Round change: ' +
      fmtCount(r.countDelta ?? 0) +
      ' · includes revealed dealer hole card</div><div class="count-tip">Hi-Lo: 2–6 = +1, 7–9 = 0, 10–A = −1. True count = running count ÷ decks remaining.</div>';
    html += edgeReviewHTML(r, bet);
    html += betSizingHTML(r);
    html +=
      '<div class="mini bet-label">Suggested practice bet for next round · 1–8 unit spread</div><div style="font-size:24px;font-weight:700;color:var(--mint);margin:3px 0">' +
      money(bet.amount) +
      ' <span style="font-size:13px;color:var(--muted)">(' +
      bet.units +
      ' × ' +
      money(s.minBet) +
      ')</span></div><div class="count-tip">' +
      (bet.due
        ? 'Cut reached: next round starts a new shoe, so use 1 unit.'
        : bet.same
          ? 'Based on unrounded true count ' + fmtCount(Number(bet.tc.toFixed(2))) + '.'
          : 'New shoe already shuffled; using its count.') +
      ' ' +
      (bet.amount > s.bank ? 'Suggested wager exceeds available virtual funds.' : '') +
      '</div><div class="count-tip" style="margin:5px 0 11px">Ramp: TC below +1 = 1u; +1 = 2u; +2 = 4u; +3 = 6u; +4 or higher = 8u. Practice ramp, not an optimal or risk-adjusted wager.</div>';
  }
  $('reviewBody').innerHTML = html;
}
