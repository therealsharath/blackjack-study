'use strict';

// Table and controls

function render() {
  syncClock();
  updateTimer();
  renderCountingSettings();
  renderRulePreview();
  if (shuffleAnimation) {
    renderShuffleFrame();
    return;
  }
  $('shuffleOverlay').hidden = true;
  if (dealAnimation) {
    renderAnimatedFrame();
    return;
  }
  const r = s.round,
    live = r && r.phase !== 'review',
    settled = live ? r.bankBefore : s.bank,
    pn = cents(settled - s.start),
    autoEnd = automaticBlackjackEnd(r);
  $('bankroll').textContent = money(settled);
  $('cashMeta').textContent = live
    ? 'Available cash ' + money(s.bank)
    : 'Starting balance ' + money(s.start);
  $('pnl').textContent = signed(pn);
  $('pnl').className = color(pn);
  $('accuracy').textContent = s.stats.decisions
    ? Math.round((100 * s.stats.correct) / s.stats.decisions) + '%'
    : '—';
  $('accuracyMeta').textContent =
    s.stats.correct + ' / ' + s.stats.decisions + ' correct decisions';
  $('perfect').textContent = s.stats.graded
    ? Math.round((100 * s.stats.perfect) / s.stats.graded) + '%'
    : '—';
  $('perfectMeta').textContent = s.stats.perfect + ' / ' + s.stats.graded + ' graded rounds';
  $('rounds').textContent = s.stats.rounds;
  $('roundsMeta').textContent =
    'W ' + s.stats.wins + ' · L ' + s.stats.losses + ' · P ' + s.stats.pushes;
  $('tableRules').textContent =
    s.decks +
    ' deck' +
    (s.decks === 1 ? '' : 's') +
    ' · ' +
    ruleLabel(live ? r.rules : s.rules) +
    ' · Min ' +
    money(s.minBet);
  $('shoeLabel').textContent =
    'Shoe ' +
    s.shoeNo +
    ' · ' +
    (s.shoe.length / 52).toFixed(1) +
    ' decks left' +
    (shuffleDue() ? ' · Cut reached' : '');
  $('shoeBar').style.width = (100 * s.shoe.length) / (s.decks * 52) + '%';
  if (r) {
    $('dealerCards').innerHTML = r.dealer
      .map((c, i) => (i === 1 && !r.holeShown ? back : cardHTML(c)))
      .join('');
    $('dealerTotal').textContent = r.holeShown
      ? (total(r.dealer).n > 21
          ? 'Bust · '
          : total(r.dealer).n === 21 && r.dealer.length === 2
            ? 'Blackjack · '
            : '') +
        showTotal(r.dealer) +
        (r.dealerStopped ? ' · No play needed' : '')
      : 'Showing ' + r.dealer[0].r;
    $('playerHands').innerHTML = r.hands
      .map(
        (h, i) =>
          '<div class="hand ' +
          (r.phase === 'player' && i === r.active ? 'active' : '') +
          '"><div class="hand-label">' +
          (r.hands.length > 1 ? 'Hand ' + (i + 1) : 'Player') +
          (r.phase === 'player' && i === r.active ? ' · Playing' : '') +
          '</div><div class="cards">' +
          h.cards.map(cardHTML).join('') +
          '</div><div class="hand-meta">' +
          esc(showTotal(h.cards)) +
          ' · ' +
          money(h.stake) +
          '</div>' +
          (r.phase === 'review'
            ? '<div class="outcome ' +
              color(h.profit) +
              '">' +
              esc(h.result) +
              ' · ' +
              signed(h.profit) +
              '</div>'
            : h.status !== 'playing'
              ? '<div class="outcome">' +
                esc(
                  h.status === 'bust'
                    ? 'Bust'
                    : h.status === 'surrender'
                      ? 'Surrendered'
                      : 'Stood',
                ) +
                '</div>'
              : '') +
          '</div>',
      )
      .join('');
    $('tableMessage').textContent =
      r.phase === 'review'
        ? autoEnd
          ? autoEnd.title
          : r.net > 0
            ? 'Round won'
            : r.net < 0
              ? 'Round lost'
              : 'Round pushed'
        : r.phase === 'insurance'
          ? 'Dealer shows an ace'
          : r.deferredPeek
            ? 'Dealer check deferred — your turn'
            : r.insuranceChoice
              ? 'No dealer blackjack — your turn'
              : '';
    $('tableSub').textContent =
      r.phase === 'review'
        ? (r.insuranceChoice ? 'Insurance offer ' + r.insuranceChoice + '. ' : '') +
          signed(r.net) +
          ' this round'
        : r.phase === 'insurance'
          ? 'Choose whether to take the side offer.'
          : r.deferredPeek
            ? 'Insurance declined. Dealer blackjack is checked after all your decisions.'
            : r.insuranceChoice
              ? 'Insurance ' +
                r.insuranceChoice +
                '. Dealer does not have blackjack. Continue with Hit, Stand or any other available play.'
              : '';
  } else {
    $('dealerCards').innerHTML = slot + slot;
    $('dealerTotal').textContent = '';
    $('playerHands').innerHTML = '<div class="cards">' + slot + slot + '</div>';
    $('tableMessage').textContent = 'Ready to deal';
    $('tableSub').textContent = 'Set your wager to start the round.';
  }
  if (!live) {
    $('controls').innerHTML =
      (autoEnd
        ? '<div class="control-note" style="margin:0 0 13px;color:var(--gold)" role="status">' +
          esc(autoEnd.detail) +
          '</div>'
        : '') +
      '<div class="deal-row"><div class="field"><label for="bet">Bet ($)</label><input id="bet" type="number" min="' +
      s.minBet +
      '" max="' +
      Math.floor(s.bank) +
      '" step="1" value="' +
      Math.max(s.minBet, Math.min(s.bet, Math.floor(s.bank))) +
      '" ' +
      (s.bank < s.minBet ? 'disabled' : '') +
      '></div><button class="btn primary" id="dealBtn" ' +
      (s.bank < s.minBet ? 'disabled' : '') +
      '>' +
      (r ? 'Deal next round' : 'Deal cards') +
      ' <kbd>D / Enter</kbd></button></div><div class="control-note">' +
      (s.bank < s.minBet
        ? 'Bankroll is below the table minimum of ' +
          money(s.minBet) +
          '. Lower the minimum or start a new session.'
        : 'Table minimum ' +
          money(s.minBet) +
          ' · Choose your wager; review appears once all hands finish.') +
      '</div><div id="controlNotice" role="status" class="notice"></div>';
    if ($('dealBtn'))
      $('dealBtn').onclick = () => {
        const b = Number($('bet').value);
        if (!Number.isInteger(b) || b < s.minBet || b > s.bank) {
          notice(
            'Enter a whole-dollar bet of at least ' +
              money(s.minBet) +
              ', within your available balance.',
          );
          return;
        }
        perform(() => deal(b));
      };
    $('bet')?.addEventListener('change', () => {
      let b = Number($('bet').value);
      if (Number.isInteger(b) && b >= s.minBet && b <= s.bank) {
        s.bet = b;
        save();
      }
    });
  } else if (r.phase === 'insurance') {
    const ev = natural(r.hands[0]) && r.rules.payout === '3:2';
    $('controls').innerHTML =
      '<div class="control-title">' +
      (ev ? 'Take even money?' : 'Take insurance?') +
      '</div><div class="action-row" style="grid-template-columns:1fr 1fr"><button type="button" class="btn" id="insuranceYes" data-ins="yes">' +
      (ev ? 'Take even money' : 'Take insurance · ' + money(r.bet / 2)) +
      '</button><button type="button" class="btn" id="insuranceNo" data-ins="no">Decline</button></div><div class="control-note">' +
      (r.rules.peekRule === 'deferDecline'
        ? 'Practice rule: declining defers the dealer check until you finish playing; accepting uses the standard peek.'
        : 'Dealer checks the hidden card after your choice. If either side has a natural blackjack the round ends; otherwise your Hit/Stand/Double options appear.') +
      '</div><div class="notice" id="controlNotice"></div>';
    $('insuranceYes').onclick = () => perform(() => insurance(true));
    $('insuranceNo').onclick = () => perform(() => insurance(false));
  } else {
    let legal = available(r, current());
    $('controls').innerHTML =
      '<div class="control-title">Choose your play' +
      (r.hands.length > 1 ? ' · Hand ' + (r.active + 1) : '') +
      '</div><div class="action-row">' +
      ['H', 'S', 'D', 'P', 'R'].map((a) => actionButton(a, legal.includes(a))).join('') +
      '</div><div class="control-note">Feedback stays hidden until the round ends.' +
      (s.bank < current().stake ? ' Insufficient available cash for new wagers.' : '') +
      '</div><div id="controlNotice" role="status" class="notice"></div>';
    $('controls')
      .querySelectorAll('[data-act]')
      .forEach((b) => (b.onclick = () => perform(() => play(b.dataset.act))));
  }
  $('activeRules').textContent = ruleDescription(s.rules);
  $('shoeRules').textContent = shoeDescription();
  $('shuffleNow').disabled = !!live;
  renderReview();
  renderHistory();
  renderMissedArchive();
  updateSave();
}
