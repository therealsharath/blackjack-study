'use strict';

// Table display helpers

function notice(t) {
  let el = $('controlNotice');
  if (el) el.textContent = t;
  else $('settingsNotice').textContent = t;
}

function cardHTML(c) {
  return (
    '<div class="card ' +
    (c.s === '♥' || c.s === '♦' ? 'red' : '') +
    '" aria-label="' +
    esc(c.r + c.s) +
    '"><b>' +
    esc(c.r) +
    '</b><span>' +
    esc(c.s) +
    '</span></div>'
  );
}
const back = '<div class="card back" aria-label="Face-down dealer card">♠</div>',
  slot = '<div class="placeholder" aria-hidden="true">♠</div>';

function actionButton(a, enabled) {
  return (
    '<button type="button" class="btn" data-act="' +
    a +
    '" ' +
    (!enabled ? 'disabled' : '') +
    '>' +
    esc(ACTIONS[a]) +
    '<kbd>' +
    a +
    '</kbd></button>'
  );
}

function automaticBlackjackEnd(r) {
  if (!r || r.phase !== 'review') return null;
  const dj = r.dealer.length === 2 && total(r.dealer).n === 21,
    pj = r.hands.some(natural);
  if (dj && pj)
    return {
      title: r.evenMoney ? 'Even money paid' : 'Both have blackjack — push',
      detail: r.evenMoney
        ? 'You accepted even money; no player action is required.'
        : 'The dealer and player both have a natural blackjack. No additional player action is allowed.',
    };
  if (dj)
    return r.deferredPeek
      ? {
          title: 'Dealer blackjack — revealed after play',
          detail:
            'Deferred-check practice: the original wager is lost, additional split or double wagers are returned, and late surrender is void against dealer blackjack.',
        }
      : {
          title: 'Dealer blackjack — round over',
          detail:
            'The dealer has an ace and a ten-value card. The peek ends the hand immediately; Hit, Stand and Double are not available.',
        };
  if (pj)
    return {
      title: r.evenMoney ? 'Even money paid' : 'Your blackjack — round over',
      detail: r.evenMoney
        ? 'You accepted even money. No additional player action is required.'
        : 'Your first two cards make a natural blackjack. No additional player action is required.',
    };
  return null;
}
