'use strict';

// Legal moves and basic strategy

function available(r, h) {
  if (!h || h.status !== 'playing') return [];
  let a = ['H', 'S'];
  const two = h.cards.length === 2,
    rules = r.rules;
  if (doubleAllowed(h, rules) && s.bank >= h.stake) a.push('D');
  if (
    two &&
    pair(h.cards) &&
    r.hands.length < rules.maxHands &&
    s.bank >= h.stake &&
    !(h.split && value(h.cards[0]) === 11)
  )
    a.push('P');
  if (rules.surrender && two && !h.split && h.actions === 0 && r.hands.length === 1) a.push('R');
  return a;
}

function advice(cards, u, legal, rules = DEFAULT_RULES) {
  const t = total(cards),
    n = t.n,
    p = pair(cards) ? value(cards[0]) : 0,
    has = (a) => legal.includes(a),
    dealer = rankLabel(u),
    h17 = rules.soft17 === 'H17',
    das = rules.das && rules.double !== 'none';
  if (
    has('R') &&
    ((h17 && p === 8 && u === 11) ||
      (!t.soft &&
        (p !== 8 || !has('P')) &&
        ((h17 && n === 17 && u === 11) ||
          (n === 16 && u >= 9) ||
          (n === 15 && (u === 10 || (h17 && u === 11))))))
  )
    return { best: 'R', reason: 'Late surrender takes priority for this matchup.' };
  if (
    has('P') &&
    (p === 11 ||
      p === 8 ||
      (p === 9 && (u <= 6 || u === 8 || u === 9)) ||
      (p === 7 && u <= 7) ||
      (p === 6 && u <= 6 && (das || u >= 3)) ||
      (p === 4 && das && (u === 5 || u === 6)) ||
      ((p === 2 || p === 3) && u <= 7 && (das || u >= 4)))
  )
    return {
      best: 'P',
      reason: 'Split this pair under the selected ' + (das ? 'DAS' : 'no-DAS') + ' rule.',
    };
  function dbl(fallback) {
    return has('D')
      ? { best: 'D', reason: 'The chart calls for doubling this total against ' + dealer + '.' }
      : {
          best: fallback,
          reason:
            'Doubling is unavailable; ' +
            ACTIONS[fallback].toLowerCase() +
            ' is the chart fallback.',
        };
  }
  if (t.soft) {
    if (n >= 20) return { best: 'S', reason: 'Stand on soft ' + n + '.' };
    if (n === 19)
      return h17 && u === 6
        ? dbl('S')
        : { best: 'S', reason: 'Stand on soft 19 under ' + rules.soft17 + '.' };
    if (n === 18) {
      if (u <= 6 && (h17 || u >= 3)) return dbl('S');
      return u <= 8
        ? {
            best: 'S',
            reason: 'Stand on soft 18 under ' + rules.soft17 + ' against ' + dealer + '.',
          }
        : { best: 'H', reason: 'Soft 18 hits against 9, 10 or ace.' };
    }
    let d =
      n === 17
        ? u >= 3 && u <= 6
        : n >= 15
          ? u >= 4 && u <= 6
          : n >= 13
            ? u >= 5 && u <= 6
            : false;
    return d ? dbl('H') : { best: 'H', reason: 'Hit this soft total against ' + dealer + '.' };
  }
  if (n >= 17)
    return {
      best: 'S',
      reason: 'Hard 17 or higher stands unless a late-surrender exception applies.',
    };
  if (n >= 13)
    return u <= 6
      ? { best: 'S', reason: 'Hard 13–16 stands against dealer 2–6.' }
      : {
          best: 'H',
          reason: 'Hit hard 13–16 against a strong dealer upcard unless surrender is available.',
        };
  if (n === 12)
    return u >= 4 && u <= 6
      ? { best: 'S', reason: 'Hard 12 stands against 4–6.' }
      : { best: 'H', reason: 'Hard 12 hits outside 4–6.' };
  if ((n === 11 && (h17 || u !== 11)) || (n === 10 && u <= 9) || (n === 9 && u >= 3 && u <= 6))
    return dbl('H');
  return { best: 'H', reason: 'Hit this hard total against ' + dealer + '.' };
}
