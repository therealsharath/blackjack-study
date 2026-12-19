'use strict';

// Round timing

function validTiming(t) {
  return (
    t &&
    Number.isSafeInteger(t.playMs) &&
    t.playMs >= 0 &&
    Number.isSafeInteger(t.checkMs) &&
    t.checkMs >= 0 &&
    typeof t.checked === 'boolean' &&
    typeof t.partial === 'boolean'
  );
}

function timingStage() {
  const r = s?.round;
  if (!r?.timing || document.hidden || shuffleAnimation) return null;
  return dealAnimation
    ? 'play'
    : r.phase === 'review'
      ? r.timing.checked
        ? null
        : 'check'
      : 'play';
}

function syncClock() {
  const now = Date.now(),
    r = s?.round;
  if (clockRound === r && r?.timing && clockStage) {
    const dt = Math.max(0, now - clockStarted);
    if (clockStage === 'play') r.timing.playMs += dt;
    else if (clockStage === 'check') r.timing.checkMs += dt;
  }
  clockRound = r;
  clockStage = timingStage();
  clockStarted = now;
}

function duration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const sec = ms / 1000;
  return sec < 60
    ? sec.toFixed(1) + 's'
    : Math.floor(sec / 60) + 'm ' + (sec % 60).toFixed(1) + 's';
}

function formatTimed(ms, partial) {
  return duration(ms) + (partial && Number.isFinite(ms) ? ' (partial)' : '');
}

function updateTimer() {
  if (shuffleAnimation) {
    $('roundTimer').textContent = 'Round timer paused · shuffling';
    return;
  }
  const r = s?.round;
  const label = r?.phase === 'review' && !dealAnimation ? 'Round time' : 'Play time';
  $('roundTimer').textContent = label + ' ' + formatTimed(r?.timing?.playMs, r?.timing?.partial);
}

function recordCountCheck() {
  const r = s?.round;
  if (!r?.timing || r.phase !== 'review' || r.timing.checked) return;
  syncClock();
  r.timing.checked = true;
  const ms = r.timing.playMs + r.timing.checkMs;
  const h = s.history.find((x) => x.round === s.stats.rounds);
  if (h) {
    h.toReviewMs = ms;
    h.timingPartial = r.timing.partial;
  }
  if (!r.timing.partial) {
    s.stats.checkedRounds++;
    s.stats.checkMsTotal += ms;
  }
  syncClock();
  save();
}

function clockTick() {
  syncClock();
  updateTimer();
  if (clockStage && Date.now() - lastClockSave >= 5000) {
    save();
    lastClockSave = Date.now();
  }
}
