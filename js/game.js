'use strict';

// Dealing, player actions and settlement

function hand(cards, stake, split = false, aces = false) {
  return { cards, stake, split, aces, status: 'playing', actions: 0, result: '', profit: 0 };
}

function deal(bet) {
  if (s.round && s.round.phase !== 'review') return;
  if (!Number.isInteger(bet) || bet < s.minBet || bet > s.bank) {
    notice(
      'Enter a whole-dollar bet of at least ' +
        money(s.minBet) +
        ', within your available bankroll.',
    );
    return;
  }
  closeReview();
  if (shuffleDue()) {
    reshuffle();
    if (beginShuffleAnimation('cut', () => perform(() => deal(bet)))) return;
  }
  s.bet = bet;
  let before = s.bank,
    countBefore = s.running;
  const betTC = s.shoe.length ? countBefore / (s.shoe.length / 52) : 0,
    betUnits = practiceUnits(betTC),
    betEvaluation = {
      trueCount: betTC,
      running: countBefore,
      min: s.minBet,
      units: betUnits,
      target: betUnits * s.minBet,
    };
  s.bank = cents(s.bank - bet);
  const p1 = draw(),
    d1 = draw(),
    p2 = draw(),
    d2 = draw(false);
  const r = (s.round = {
    phase: 'player',
    timing: { playMs: 0, checkMs: 0, checked: false, partial: false },
    betEvaluation,
    rules: { ...s.rules },
    dealer: [d1, d2],
    hands: [hand([p1, p2], bet)],
    active: 0,
    decisions: [],
    bankBefore: before,
    countBefore,
    bet,
    insurance: 0,
    peeked: false,
    holeShown: false,
    net: 0,
    shoeNo: s.shoeNo,
  });
  syncClock();
  if (
    r.rules.insurance &&
    value(d1) === 11 &&
    (s.bank >= bet / 2 || (natural(r.hands[0]) && r.rules.payout === '3:2'))
  ) {
    r.phase = 'insurance';
    return;
  }
  afterPeek();
}

function afterPeek() {
  const r = s.round;
  if (!r || r.phase === 'review') return;
  r.peeked = true;
  const dbj = r.dealer.length === 2 && total(r.dealer).n === 21,
    pbj = natural(r.hands[0]);
  if (dbj || pbj) {
    r.automaticEnd = dbj
      ? 'Dealer blackjack'
      : r.evenMoney
        ? 'Even money accepted'
        : 'Player blackjack';
    r.hands[0].status = 'stood';
    settle();
    return;
  }
  r.active = 0;
  r.hands[0].status = 'playing';
  r.phase = 'player';
  r.holeShown = false;
}

function insurance(take) {
  const r = s.round;
  if (r?.phase !== 'insurance') return;
  const ev = natural(r.hands[0]) && r.rules.payout === '3:2';
  if (take && !ev && s.bank < r.bet / 2) return;
  r.decisions.push({
    label: ev ? 'Even money offer' : 'Insurance offer',
    chosen: take ? 'I' : 'N',
    best: 'N',
    reason: 'The basic strategy chart declines insurance and even money.',
    even: ev,
  });
  r.insuranceChoice = take ? 'accepted' : 'declined';
  if (take) {
    if (ev) r.evenMoney = true;
    else {
      r.insurance = r.bet / 2;
      s.bank = cents(s.bank - r.insurance);
    }
  }
  if (!take && r.rules.peekRule === 'deferDecline' && !natural(r.hands[0])) {
    r.deferredPeek = true;
    r.peeked = false;
    r.active = 0;
    r.hands[0].status = 'playing';
    r.phase = 'player';
    r.holeShown = false;
    return;
  }
  afterPeek();
}

function activate() {
  const r = s.round;
  for (let i = r.active; i < r.hands.length; i++) {
    const h = r.hands[i];
    if (h.status !== 'playing') continue;
    r.active = i;
    if (h.cards.length === 1) h.cards.push(draw());
    const n = total(h.cards).n;
    if (h.aces || n === 21) {
      h.status = 'stood';
      continue;
    }
    return;
  }
  settle();
}

function play(a) {
  const r = s.round,
    h = current();
  if (r?.phase !== 'player' || !h) return;
  const legal = available(r, h);
  if (!legal.includes(a)) return;
  const { best, reason } = advice(h.cards, value(r.dealer[0]), legal, r.rules);
  r.decisions.push({
    label: cardText(h.cards) + ' vs ' + cardText([r.dealer[0]]),
    chosen: a,
    best,
    reason,
    legal: legal.slice(),
  });
  h.actions++;
  if (a === 'H') {
    h.cards.push(draw());
    let n = total(h.cards).n;
    if (n > 21) h.status = 'bust';
    else if (n === 21) h.status = 'stood';
    else return;
  }
  if (a === 'S') h.status = 'stood';
  if (a === 'R') h.status = 'surrender';
  if (a === 'D') {
    s.bank = cents(s.bank - h.stake);
    h.stake *= 2;
    h.cards.push(draw());
    h.status = total(h.cards).n > 21 ? 'bust' : 'stood';
  }
  if (a === 'P') {
    s.bank = cents(s.bank - h.stake);
    const [c1, c2] = h.cards,
      aces = value(c1) === 11;
    const left = hand([c1], h.stake, true, aces),
      right = hand([c2], h.stake, true, aces);
    r.hands.splice(r.active, 1, left, right);
    activate();
    return;
  }
  r.active++;
  activate();
}

function settle() {
  const r = s.round;
  if (r.phase === 'review') return;
  r.holeShown = true;
  r.peeked = true;
  s.running += hiLo(r.dealer[1]);
  const dbj = total(r.dealer).n === 21,
    anyLive = r.hands.some((h) => h.status !== 'bust' && h.status !== 'surrender' && !natural(h));
  if (!dbj && anyLive) {
    let d = total(r.dealer);
    while (d.n < 17 || (d.n === 17 && d.soft && r.rules.soft17 === 'H17')) {
      r.dealer.push(draw());
      d = total(r.dealer);
    }
  }
  const d = total(r.dealer).n;
  for (const [idx, h] of r.hands.entries()) {
    let pay = 0,
      n = total(h.cards).n;
    if (dbj && r.deferredPeek) {
      pay = h.stake - (idx === 0 ? r.bet : 0);
      h.result = idx === 0 ? 'Dealer blackjack · original bet lost' : 'Extra wager returned';
    } else if (r.evenMoney && natural(h)) {
      pay = h.stake * 2;
      h.result = 'Even money';
    } else if (h.status === 'surrender') {
      pay = h.stake / 2;
      h.result = 'Surrender';
    } else if (h.status === 'bust' || n > 21) {
      h.result = 'Bust';
    } else if (dbj) {
      if (natural(h)) {
        pay = h.stake;
        h.result = 'Push';
      } else h.result = 'Dealer blackjack';
    } else if (natural(h)) {
      pay = h.stake * (r.rules.payout === '3:2' ? 2.5 : r.rules.payout === '6:5' ? 2.2 : 2);
      h.result = 'Blackjack';
    } else if (d > 21 || n > d) {
      pay = h.stake * 2;
      h.result = 'Win';
    } else if (n === d) {
      pay = h.stake;
      h.result = 'Push';
    } else h.result = 'Loss';
    h.profit = cents(pay - h.stake);
    s.bank = cents(s.bank + pay);
    h.status = 'done';
  }
  if (r.insurance && dbj) s.bank = cents(s.bank + r.insurance * 3);
  r.insuranceNet = r.insurance ? (dbj ? r.insurance * 2 : -r.insurance) : 0;
  r.net = cents(s.bank - r.bankBefore);
  syncClock();
  r.phase = 'review';
  syncClock();
  closeReview();
  r.active = -1;
  r.running = s.running;
  r.countDelta = r.running - r.countBefore;
  r.remaining = s.shoe.length / 52;
  r.trueCount = r.remaining ? r.running / r.remaining : 0;
  r.dealerStopped = !dbj && !anyLive && d < 17;
  const count = r.decisions.length,
    correct = r.decisions.filter((x) => x.chosen === x.best).length;
  r.correct = correct;
  s.stats.rounds++;
  if (r.timing && !r.timing.partial) {
    s.stats.timedRounds++;
    s.stats.playMsTotal += r.timing.playMs;
  }
  if (count) {
    s.stats.graded++;
    s.stats.decisions += count;
    s.stats.correct += correct;
    if (correct === count) s.stats.perfect++;
  }
  if (r.net > 0) s.stats.wins++;
  else if (r.net < 0) s.stats.losses++;
  else s.stats.pushes++;
  s.history.unshift({
    round: s.stats.rounds,
    bet: r.bet,
    betEvaluation: r.betEvaluation ? clone(r.betEvaluation) : null,
    playMs: r.timing?.playMs ?? null,
    toReviewMs: null,
    timingPartial: r.timing?.partial ?? false,
    hand: r.hands.map((h) => cardText(h.cards)).join(' / '),
    dealer: cardText(r.dealer),
    net: r.net,
    total: count,
    correct,
    running: r.running,
    trueCount: r.trueCount,
    shoe: r.shoeNo,
  });
  s.history = s.history.slice(0, 100);
  if (correct < count) {
    s.missed.unshift(makeMissed(s.history[0], s.sessionNo, r, s.decks));
    s.missed = s.missed.slice(0, MISSED_LIMIT);
  }
}

function perform(fn) {
  if (dealAnimation || shuffleAnimation) return;
  syncClock();
  const prior = s.round,
    backup = clone(s);
  try {
    fn();
    syncClock();
    if (shuffleAnimation) {
      save();
      return;
    }
    const animated = beginDealAnimation(backup.round, s.round, prior !== s.round);
    save();
    if (!animated) render();
  } catch (e) {
    console.error(e);
    abortDealAnimation();
    s = backup;
    if (e.message === 'Shoe exhausted') {
      if (s.round && s.round.phase !== 'review') s.bank = s.round.bankBefore;
      s.round = null;
      reshuffle();
      save();
      render();
      const ready = () => {
        render();
        notice(
          'The shoe ran out mid-round. The round was voided, all wagers returned, and a new shoe shuffled.',
        );
      };
      if (!beginShuffleAnimation('exhausted', ready)) ready();
    } else {
      syncClock();
      save();
      render();
      notice('Could not complete the action. Your previous progress is intact.');
    }
  }
}
