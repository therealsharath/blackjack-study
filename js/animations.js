'use strict';

// Shuffle and deal animations

function dealingFrames(before, target, fresh, remaining) {
  if (!target || (!fresh && !before)) return null;
  const sum = (r) => r.dealer.length + r.hands.reduce((n, h) => n + h.cards.length, 0),
    draws = Math.max(0, sum(target) - (fresh ? 0 : sum(before)));
  const frame = {
    dealer: fresh ? [] : before.dealer.slice(),
    holeShown: fresh ? false : before.holeShown,
    hands: target.hands.map((h) => ({ cards: [], stake: h.stake })),
    remaining: remaining + draws,
    label: 'Dealer is dealing',
  };
  const steps = [];
  const add = (label, drawn = true) => {
    if (drawn) frame.remaining--;
    frame.label = label;
    steps.push(clone(frame));
  };
  if (!fresh) {
    const split = target.hands.length > before.hands.length,
      idx = before.active;
    target.hands.forEach((h, i) => {
      let n;
      if (split && (i === idx || i === idx + 1)) n = 1;
      else {
        const priorIndex = split && i > idx + 1 ? i - 1 : i;
        n = before.hands[priorIndex]?.cards.length || 0;
      }
      frame.hands[i].cards = h.cards.slice(0, n);
    });
  }
  const base = clone(frame);
  if (fresh) {
    const h = target.hands[0];
    frame.hands[0].cards.push(h.cards[0]);
    add('Your first card');
    frame.dealer.push(target.dealer[0]);
    add('Dealer upcard');
    frame.hands[0].cards.push(h.cards[1]);
    add('Your second card');
    frame.dealer.push(target.dealer[1]);
    add('Dealer hole card · face down');
  } else {
    target.hands.forEach((h, i) => {
      while (frame.hands[i].cards.length < h.cards.length) {
        frame.hands[i].cards.push(h.cards[frame.hands[i].cards.length]);
        add(target.hands.length > 1 ? 'Card dealt to hand ' + (i + 1) : 'Your next card');
      }
    });
  }
  if (target.holeShown && !frame.holeShown) {
    frame.holeShown = true;
    add('Dealer reveals the hole card', false);
  }
  while (frame.dealer.length < target.dealer.length) {
    frame.dealer.push(target.dealer[frame.dealer.length]);
    add('Dealer draws a card');
  }
  return { base, steps };
}

function setAnimationLocks(on) {
  for (const id of [
    'applyRules',
    'applyMinimum',
    'newSession',
    'resetAll',
    'shuffleNow',
    'import',
    'export',
    'countingEnabled',
  ])
    $(id).disabled = on;
}

function renderShuffleFrame() {
  const a = shuffleAnimation;
  if (!a) return;
  $('shuffleOverlay').hidden = false;
  $('shuffleSub').textContent =
    'Shoe ' + s.shoeNo + ' · ' + s.decks + ' deck' + (s.decks === 1 ? '' : 's');
  $('shuffleWait').textContent =
    a.reason === 'cut'
      ? 'Cut card reached. Next hand will deal automatically.'
      : a.reason === 'exhausted'
        ? 'Shoe exhausted. All wagers returned.'
        : 'Preparing a fresh shoe. Please wait.';
  $('controls').innerHTML =
    '<div class="dealing-status" role="status"><span class="dot"></span> Shuffling — dealing and play controls are temporarily paused.</div>';
  $('tableMessage').textContent = 'Shuffling cards…';
  $('tableSub').textContent = 'Preparing shoe ' + s.shoeNo;
  $('shoeLabel').textContent = 'Shoe ' + s.shoeNo + ' · Shuffling';
  $('shoeBar').style.width = '100%';
  $('reviewBody').innerHTML =
    '<p class="mini">Wait until the shuffle finishes to open the round review.</p>';
  updateTimer();
}

function scheduleShuffle() {
  if (!shuffleAnimation || document.hidden || shuffleTimeout !== null) return;
  const a = shuffleAnimation;
  shuffleTimeout = setTimeout(() => {
    shuffleTimeout = null;
    if (shuffleAnimation !== a || document.hidden) return;
    finishShuffleAnimation();
  }, SHUFFLE_MS);
}

function finishShuffleAnimation() {
  const a = shuffleAnimation;
  if (!a) return;
  syncClock();
  shuffleAnimation = null;
  $('shuffleOverlay').hidden = true;
  setAnimationLocks(false);
  closeReview();
  syncClock();
  if (a.after) a.after();
  else {
    save();
    render();
  }
}

function beginShuffleAnimation(reason, after = null) {
  if (typeof setTimeout !== 'function' || shuffleAnimation || dealAnimation) return false;
  syncClock();
  shuffleAnimation = { reason, after };
  syncClock();
  closeReview();
  setAnimationLocks(true);
  renderShuffleFrame();
  renderHistory();
  renderMissedArchive();
  scheduleShuffle();
  return true;
}

function renderAnimatedFrame() {
  const a = dealAnimation;
  if (!a) return;
  const f = a.frame,
    r = s.round;
  $('tableRules').textContent =
    s.decks +
    ' deck' +
    (s.decks === 1 ? '' : 's') +
    ' · ' +
    ruleLabel(r.rules) +
    ' · Min ' +
    money(s.minBet);
  $('shoeLabel').textContent =
    'Shoe ' +
    s.shoeNo +
    ' · ' +
    (Math.max(0, f.remaining) / 52).toFixed(1) +
    ' decks left' +
    (f.remaining <= s.shoeProfile.cut ? ' · Cut reached' : '');
  $('shoeBar').style.width = (100 * f.remaining) / (s.decks * 52) + '%';
  $('dealerCards').innerHTML = f.dealer.length
    ? f.dealer.map((c, i) => (i === 1 && !f.holeShown ? back : cardHTML(c))).join('')
    : slot;
  $('dealerTotal').textContent = f.dealer.length
    ? f.holeShown
      ? showTotal(f.dealer)
      : 'Showing ' + f.dealer[0].r
    : '';
  $('playerHands').innerHTML = f.hands
    .map(
      (h, i) =>
        '<div class="hand"><div class="hand-label">' +
        (f.hands.length > 1 ? 'Hand ' + (i + 1) : 'Player') +
        '</div><div class="cards">' +
        (h.cards.length ? h.cards.map(cardHTML).join('') : slot) +
        '</div><div class="hand-meta">' +
        (h.cards.length ? esc(showTotal(h.cards)) + ' · ' : '') +
        money(h.stake) +
        '</div></div>',
    )
    .join('');
  $('tableMessage').textContent = 'Dealing…';
  $('tableSub').textContent = f.label;
  $('bankroll').textContent = money(r.bankBefore);
  $('cashMeta').textContent = 'Cards being dealt';
  $('controls').innerHTML =
    '<div class="dealing-status" role="status"><span class="dot"></span> Wait for the dealer to finish dealing.</div>';
  $('reviewBody').innerHTML =
    '<p class="mini">Wait until all cards are revealed to open the round review.</p>';
  updateTimer();
}

function reconcileAnimationTiming() {
  const r = s?.round;
  if (!dealAnimation || r?.phase !== 'review' || !r.timing) return;
  const h = s.history[0];
  if (h?.round !== s.stats.rounds || !Number.isFinite(h.playMs)) return;
  const delta = Math.max(0, r.timing.playMs - h.playMs);
  h.playMs = r.timing.playMs;
  if (!r.timing.partial) s.stats.playMsTotal += delta;
}

function abortDealAnimation() {
  if (dealTimeout !== null && typeof clearTimeout === 'function') clearTimeout(dealTimeout);
  dealTimeout = null;
  if (dealAnimation) {
    dealAnimation = null;
    setAnimationLocks(false);
  }
}

function finishDealAnimation() {
  if (!dealAnimation) return;
  syncClock();
  reconcileAnimationTiming();
  if (s.round?.phase === 'review' && s.round.timing && !s.round.timing.checked)
    s.round.timing.checkMs = 0;
  abortDealAnimation();
  closeReview();
  syncClock();
  save();
  render();
}

function scheduleDealFrame() {
  if (!dealAnimation || document.hidden || dealTimeout !== null) return;
  const a = dealAnimation,
    delay = a.index >= a.steps.length ? Math.max(100, a.pace / 3) : a.pace;
  dealTimeout = setTimeout(() => {
    dealTimeout = null;
    if (dealAnimation !== a || document.hidden) return;
    if (a.index >= a.steps.length) {
      finishDealAnimation();
      return;
    }
    a.frame = a.steps[a.index++];
    renderAnimatedFrame();
    scheduleDealFrame();
  }, delay);
}

function beginDealAnimation(before, target, fresh) {
  if (!target || typeof setTimeout !== 'function' || Number(target.rules.dealPace) === 0)
    return false;
  if (!fresh && before?.phase === 'review') return false;
  const seq = dealingFrames(before, target, fresh, s.shoe.length);
  if (!seq || !seq.steps.length) return false;
  dealAnimation = {
    frame: seq.base,
    steps: seq.steps,
    index: 0,
    pace: Number(target.rules.dealPace),
  };
  syncClock();
  if (target.phase === 'review' && target.timing && !target.timing.checked)
    target.timing.checkMs = 0;
  closeReview();
  setAnimationLocks(true);
  renderAnimatedFrame();
  scheduleDealFrame();
  return true;
}
