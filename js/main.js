'use strict';

// Keyboard shortcuts

function handleKeyboard(e) {
  if (dealAnimation || shuffleAnimation) return;
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toUpperCase(),
    focus = document.activeElement,
    r = s.round,
    between = !r || r.phase === 'review';
  if (
    focus?.isContentEditable ||
    (['INPUT', 'SELECT', 'TEXTAREA'].includes(focus?.tagName) &&
      !(between && focus.id === 'bet' && k === 'D'))
  )
    return;
  if (r?.phase === 'insurance' && ['Y', 'N'].includes(k)) {
    e.preventDefault();
    perform(() => insurance(k === 'Y'));
    return;
  }
  if (r?.phase === 'player' && available(r, current()).includes(k)) {
    e.preventDefault();
    perform(() => play(k));
    return;
  }
  if (between && k === 'R') {
    e.preventDefault();
    $('reviewDetails').open = !$('reviewDetails').open;
    renderReview();
    renderHistory();
    renderMissedArchive();
    return;
  }
  if (
    between &&
    (k === 'D' || (k === 'ENTER' && !['BUTTON', 'SUMMARY', 'A'].includes(focus?.tagName))) &&
    s.bank >= s.minBet
  ) {
    e.preventDefault();
    $('dealBtn')?.click();
  }
}

// Review and history events
$('missedDetails').addEventListener('toggle', renderMissedArchive);
$('missedFilter').onchange = () => {
  selectedMissed = null;
  missedPage = 0;
  renderMissedArchive();
};
$('missedList').onclick = (e) => {
  const page = e.target.closest?.('[data-archive-page]');
  if (page) {
    missedPage += page.dataset.archivePage === 'next' ? 1 : -1;
    selectedMissed = null;
    renderMissedArchive();
    return;
  }
  const mark = e.target.closest?.('[data-mark-missed]');
  if (mark) {
    missedMark(mark.dataset.markMissed);
    return;
  }
  const summary = e.target.closest?.('summary');
  if (summary?.parentElement?.dataset?.missedId)
    selectedMissed = summary.parentElement.open ? null : summary.parentElement.dataset.missedId;
};
$('history').onclick = (e) => {
  const b = e.target.closest?.('[data-review-missed]');
  if (b) openMissed(b.dataset.reviewMissed);
};
$('reviewDetails').addEventListener('toggle', () => {
  renderReview();
  renderHistory();
  renderMissedArchive();
});

// Settings and session events
for (const id of [
  'soft17',
  'payout',
  'das',
  'surrenderRule',
  'doubleRule',
  'maxHands',
  'insuranceRule',
  'peekRule',
  'penetration',
  'dealStyle',
  'dealPace',
  'burnRule',
])
  $(id).addEventListener('change', handleRuleDraftChange);
$('ruleSettings').addEventListener('toggle', handleRulesToggle);
$('countingEnabled').addEventListener('change', () => {
  s.countingEnabled = $('countingEnabled').checked === true;
  save();
  render();
});
$('applyRules').onclick = () => {
  const rules = readRules();
  if (!validRules(rules)) {
    $('ruleNotice').textContent = 'Please choose valid table rules.';
    return;
  }
  s.rules = rules;
  save();
  render();
  $('ruleNotice').textContent =
    'Rules saved. Gameplay rules and pace apply next round; cut card, dealing style and burn settings apply at the next shuffle.';
};
$('shuffleNow').onclick = () => {
  if (dealAnimation || shuffleAnimation || (s.round && s.round.phase !== 'review')) return;
  reshuffle();
  save();
  const ready = () => {
    render();
    $('ruleNotice').textContent = s.countingEnabled
      ? 'New shoe shuffled. Count restarted; bankroll and statistics unchanged.'
      : 'New shoe shuffled. Bankroll and statistics unchanged.';
  };
  if (!beginShuffleAnimation('manual', ready)) ready();
};
$('applyMinimum').onclick = () => {
  const min = Number($('minBet').value);
  if (!validMinimum(min)) {
    $('settingsNotice').textContent = 'Choose a whole-dollar minimum bet from $1 to $1 billion.';
    return;
  }
  s.minBet = min;
  s.bet = Math.max(s.bet, min);
  save();
  render();
  $('settingsNotice').textContent =
    'Minimum bet set to ' + money(min) + ' for future rounds. Your progress is unchanged.';
};
$('newSession').onclick = () => {
  const start = Number($('startAmount').value),
    decks = Number($('decks').value),
    min = Number($('minBet').value);
  if (!validMinimum(min) || min > start) {
    $('settingsNotice').textContent =
      'Choose a valid whole-dollar minimum bet no greater than the starting bankroll.';
    return;
  }
  if (!Number.isInteger(start) || start < 1 || start > 1000000000 || !DECKS.includes(decks)) {
    $('settingsNotice').textContent =
      'Choose a whole-dollar starting bankroll from $1 to $1 billion and a valid deck count.';
    return;
  }
  if (
    (s.stats.rounds || s.round) &&
    !confirm(
      'Start a new session? Your current game, recent history, and statistics will be reset. The missed-hand archive will be retained. Export a backup first if you want to keep everything.',
    )
  )
    return;
  const rules = readRules();
  if (!validRules(rules)) {
    $('settingsNotice').textContent = 'Choose valid table rules.';
    return;
  }
  const oldArchive = s.missed,
    nextSession = s.sessionNo + 1;
  s = initial(start, decks, min, rules, s.countingEnabled);
  s.missed = oldArchive;
  s.sessionNo = nextSession;
  selectedMissed = null;
  missedPage = 0;
  closeReview();
  save();
  fillSettings();
  render();
  $('settingsNotice').textContent = 'New session started.';
  beginShuffleAnimation('session');
};

$('resetAll').onclick = () => {
  if (dealAnimation || shuffleAnimation) return;
  if (!confirm('Reset all statistics and saved progress? This clears your bankroll, current game, history, missed-hand archive, and settings. Export a backup first if you want to keep them.')) return;
  s = initial();
  selectedMissed = null;
  missedPage = 0;
  $('missedFilter').value = 'all';
  closeReview();
  setPerformanceVisibility(false);
  fillSettings();
  save();
  render();
  $('settingsNotice').textContent = storageOK
    ? 'All statistics and saved progress reset.'
    : 'Progress reset for this visit. Browser storage could not be updated.';
  beginShuffleAnimation('session');
};

// Backup export and import
$('export').onclick = () => {
  const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = 'blackjack-lab-progress.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('settingsNotice').textContent = 'Backup file prepared.';
};
$('import').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 8000000) throw Error('Backup too large');
    const x = migrate(JSON.parse(await f.text()));
    if (!isValid(x)) throw Error('Not a compatible Blackjack Lab backup');
    if (!confirm('Restore this backup? It replaces current progress.')) return;
    s = x;
    closeReview();
    save();
    fillSettings();
    render();
    $('settingsNotice').textContent = 'Backup restored.';
  } catch (err) {
    $('settingsNotice').textContent = 'Could not import: ' + err.message;
  } finally {
    e.target.value = '';
  }
};

// Display and keyboard events
$('performanceToggle').onclick = () => setPerformanceVisibility($('accuracyMetric').hidden);
document.addEventListener('keydown', handleKeyboard);

// Startup and page lifecycle
s = load();
closeReview();
setPerformanceVisibility(false);
fillSettings();
save();
render();
if (loadedFresh) beginShuffleAnimation('session');
document.addEventListener('visibilitychange', () => {
  syncClock();
  if (document.hidden) {
    if (dealTimeout !== null) {
      clearTimeout(dealTimeout);
      dealTimeout = null;
    }
    if (shuffleTimeout !== null) {
      clearTimeout(shuffleTimeout);
      shuffleTimeout = null;
    }
  } else {
    scheduleShuffle();
    scheduleDealFrame();
  }
  save();
  updateTimer();
});
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    syncClock();
    if (dealTimeout !== null) {
      clearTimeout(dealTimeout);
      dealTimeout = null;
    }
    if (shuffleTimeout !== null) {
      clearTimeout(shuffleTimeout);
      shuffleTimeout = null;
    }
    clockStage = null;
    save();
  });
  window.addEventListener('pageshow', () => {
    syncClock();
    scheduleShuffle();
    scheduleDealFrame();
    updateTimer();
  });
}
if (typeof setInterval === 'function') setInterval(clockTick, 250);
