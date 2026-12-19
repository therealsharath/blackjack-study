'use strict';

// Table rules

function validRules(r) {
  return (
    r &&
    ['0', '300', '600', '1000'].includes(r.dealPace) &&
    ['standard', 'deferDecline'].includes(r.peekRule) &&
    ['auto', '50', '60', '65', '70', '75', '80', '85'].includes(r.penetration) &&
    ['auto', 'shoe', 'pitch'].includes(r.dealStyle) &&
    ['hidden', 'visible', 'none'].includes(r.burn) &&
    ['H17', 'S17'].includes(r.soft17) &&
    ['3:2', '6:5', '1:1'].includes(r.payout) &&
    typeof r.das === 'boolean' &&
    typeof r.surrender === 'boolean' &&
    ['any', '9-11', '10-11', 'none'].includes(r.double) &&
    [1, 2, 3, 4].includes(r.maxHands) &&
    typeof r.insurance === 'boolean'
  );
}

function ruleLabel(r) {
  return (
    r.soft17 +
    ' · ' +
    r.payout +
    ' · ' +
    (r.das && r.double !== 'none' ? 'DAS' : 'No DAS') +
    ' · ' +
    (r.surrender ? 'LS' : 'No LS')
  );
}

function ruleDescription(r) {
  return (
    (r.soft17 === 'H17' ? 'Dealer hits soft 17' : 'Dealer stands on all 17s') +
    ' · Blackjack ' +
    r.payout +
    ' · ' +
    (r.double === 'any'
      ? 'Double on any two cards'
      : r.double === 'none'
        ? 'No doubling'
        : 'Double on hard ' + r.double) +
    ' · ' +
    (r.das && r.double !== 'none' ? 'DAS allowed' : 'No DAS') +
    ' · ' +
    (r.surrender ? 'Late surrender' : 'No surrender') +
    ' · ' +
    (r.maxHands === 1 ? 'No splitting' : 'Up to ' + r.maxHands + ' hands after splitting') +
    ' · ' +
    (r.insurance ? 'Insurance offered' : 'No insurance') +
    ' · ' +
    (r.peekRule === 'standard'
      ? 'US hole-card peek'
      : 'Practice: defer peek after insurance decline; original wager only if dealer blackjack') +
    ' · Split aces receive one card, no resplitting aces. Hard 17 always stands. Dealer pace: ' +
    (r.dealPace === '0' ? 'instant' : Number(r.dealPace) / 1000 + 's per card') +
    '.'
  );
}

function doubleAllowed(h, r) {
  if (h.cards.length !== 2 || r.double === 'none' || (h.split && !r.das)) return false;
  if (r.double === 'any') return true;
  const t = total(h.cards);
  return !t.soft && t.n >= Number(r.double.split('-')[0]) && t.n <= 11;
}
