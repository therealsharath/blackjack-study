'use strict';

// Session creation, validation and local storage

function initial(
  start = 600,
  decks = 6,
  minBet = 25,
  rules = DEFAULT_RULES,
  countingEnabled = true,
) {
  return {
    version: VERSION,
    start,
    bank: start,
    decks,
    minBet,
    countingEnabled,
    rules: { ...rules },
    bet: Math.max(minBet, Math.min(10, start)),
    ...makeShoe(decks, rules),
    shoeNo: 1,
    round: null,
    stats: { ...initialStats },
    history: [],
    sessionNo: 1,
    missed: [],
  };
}

function validMinimum(n) {
  return Number.isInteger(n) && n >= 1 && n <= 1000000000;
}

function validBetEvaluation(e) {
  return (
    e == null ||
    (Number.isFinite(e.trueCount) &&
      Number.isSafeInteger(e.running) &&
      validMinimum(e.min) &&
      [1, 2, 4, 6, 8].includes(e.units) &&
      e.target === e.units * e.min)
  );
}

function missedID(m) {
  return m.session + ':' + m.round;
}

function makeMissed(h, session, r = null, decks = null) {
  return {
    session,
    round: h.round,
    hand: h.hand,
    dealer: h.dealer,
    net: h.net,
    total: h.total,
    correct: h.correct,
    reviewed: false,
    rules: r
      ? (decks ? decks + ' decks · ' : '') +
        ruleLabel(r.rules) +
        (r.deferredPeek ? ' · Deferred peek' : '')
      : null,
    decisions: r ? clone(r.decisions) : null,
  };
}

function validMissed(m) {
  return (
    m &&
    Number.isSafeInteger(m.session) &&
    m.session >= 1 &&
    Number.isSafeInteger(m.round) &&
    m.round >= 1 &&
    typeof m.hand === 'string' &&
    typeof m.dealer === 'string' &&
    Number.isFinite(m.net) &&
    Number.isSafeInteger(m.total) &&
    Number.isSafeInteger(m.correct) &&
    m.total > m.correct &&
    m.correct >= 0 &&
    typeof m.reviewed === 'boolean' &&
    (m.rules === null || typeof m.rules === 'string') &&
    (m.decisions === null ||
      (Array.isArray(m.decisions) &&
        m.decisions.length === m.total &&
        m.decisions.every(
          (d) =>
            d &&
            ACTIONS[d.chosen] &&
            ACTIONS[d.best] &&
            typeof d.label === 'string' &&
            typeof d.reason === 'string',
        )))
  );
}

function migrate(x) {
  if (x && typeof x === 'object') {
    if (x.countingEnabled === undefined) x.countingEnabled = true;
    if (x.sessionNo === undefined) x.sessionNo = 1;
    if (x.stats && typeof x.stats === 'object')
      for (const k of ['timedRounds', 'playMsTotal', 'checkedRounds', 'checkMsTotal'])
        if (x.stats[k] === undefined) x.stats[k] = 0;
    if (x.round && x.round.phase !== 'review' && x.round.timing === undefined)
      x.round.timing = { playMs: 0, checkMs: 0, checked: false, partial: true };
    if (x.minBet === undefined) x.minBet = 1;
    if (x.rules === undefined) x.rules = { ...DEFAULT_RULES };
    else if (x.rules && typeof x.rules === 'object') x.rules = { ...DEFAULT_RULES, ...x.rules };
    if (x.round) {
      if (x.round.rules === undefined) x.round.rules = { ...DEFAULT_RULES };
      else if (x.round.rules && typeof x.round.rules === 'object')
        x.round.rules = { ...DEFAULT_RULES, ...x.round.rules };
    }
    if (x.shoeProfile === undefined && DECKS.includes(x.decks) && validRules(x.rules))
      x.shoeProfile = shoeProfile(x.decks, x.rules);
    if (x.missed === undefined && Array.isArray(x.history)) {
      const current = x.round?.phase === 'review' ? x.round : null;
      x.missed = x.history
        .filter(
          (h) =>
            h && Number.isInteger(h.total) && Number.isInteger(h.correct) && h.correct < h.total,
        )
        .map((h) =>
          makeMissed(
            h,
            x.sessionNo,
            current && h.round === x.stats?.rounds && Array.isArray(current.decisions)
              ? current
              : null,
            x.decks,
          ),
        )
        .slice(0, MISSED_LIMIT);
    }
  }
  return x;
}

function isValid(x) {
  try {
    if (
      !x ||
      x.version !== VERSION ||
      typeof x.countingEnabled !== 'boolean' ||
      !DECKS.includes(x.decks) ||
      !validRules(x.rules) ||
      !validShoeProfile(x.shoeProfile, x.decks) ||
      !Number.isFinite(x.start) ||
      x.start < 1 ||
      x.start > MAX ||
      !Number.isFinite(x.bank) ||
      x.bank < 0 ||
      x.bank > MAX ||
      !validMinimum(x.minBet) ||
      !Number.isFinite(x.bet) ||
      x.bet < x.minBet ||
      !Number.isInteger(x.shoeNo) ||
      !Number.isInteger(x.running) ||
      !Array.isArray(x.shoe) ||
      x.shoe.length > x.decks * 52 ||
      !x.shoe.every(validCard) ||
      !Array.isArray(x.history) ||
      x.history.length > 100 ||
      !Number.isSafeInteger(x.sessionNo) ||
      x.sessionNo < 1 ||
      !Array.isArray(x.missed) ||
      x.missed.length > MISSED_LIMIT ||
      !x.missed.every(validMissed)
    )
      return false;
    for (const k of Object.keys(initialStats))
      if (!Number.isSafeInteger(x.stats?.[k]) || x.stats[k] < 0) return false;
    for (const h of x.history)
      if (
        !h ||
        !validBetEvaluation(h.betEvaluation) ||
        !Number.isSafeInteger(h.round) ||
        typeof h.hand !== 'string' ||
        typeof h.dealer !== 'string' ||
        !Number.isFinite(h.net) ||
        !Number.isSafeInteger(h.total) ||
        !Number.isSafeInteger(h.correct) ||
        !Number.isFinite(h.running) ||
        !Number.isFinite(h.trueCount)
      )
        return false;
    if (x.round) {
      const r = x.round;
      if (!validBetEvaluation(r.betEvaluation)) return false;
      if (r.timing !== undefined && !validTiming(r.timing)) return false;
      if (
        !validRules(r.rules) ||
        !['insurance', 'player', 'review'].includes(r.phase) ||
        !Array.isArray(r.dealer) ||
        r.dealer.length < 2 ||
        !r.dealer.every(validCard) ||
        !Array.isArray(r.hands) ||
        r.hands.length < 1 ||
        r.hands.length > 4 ||
        !Number.isFinite(r.bankBefore) ||
        !Number.isFinite(r.countBefore) ||
        !Number.isInteger(r.active) ||
        !Array.isArray(r.decisions) ||
        !Number.isFinite(r.insurance) ||
        !Number.isFinite(r.bet) ||
        r.bet <= 0 ||
        r.insurance < 0
      )
        return false;
      if (r.phase === 'player' && (r.active < 0 || r.active >= r.hands.length)) return false;
      for (const h of r.hands)
        if (
          !Array.isArray(h.cards) ||
          !h.cards.length ||
          !h.cards.every(validCard) ||
          !Number.isFinite(h.stake) ||
          h.stake <= 0 ||
          !['playing', 'stood', 'bust', 'surrender', 'done'].includes(h.status) ||
          !Number.isInteger(h.actions) ||
          !Number.isFinite(h.profit) ||
          typeof h.result !== 'string'
        )
          return false;
      for (const d of r.decisions)
        if (
          !ACTIONS[d.chosen] ||
          !ACTIONS[d.best] ||
          typeof d.label !== 'string' ||
          typeof d.reason !== 'string'
        )
          return false;
      if (
        r.phase === 'review' &&
        (!Number.isFinite(r.net) ||
          !Number.isFinite(r.running) ||
          !Number.isFinite(r.trueCount) ||
          !Number.isFinite(r.remaining) ||
          !Number.isSafeInteger(r.correct))
      )
        return false;
    }
    return true;
  } catch {
    return false;
  }
}
const initialStats = {
  rounds: 0,
  graded: 0,
  perfect: 0,
  decisions: 0,
  correct: 0,
  wins: 0,
  losses: 0,
  pushes: 0,
  timedRounds: 0,
  playMsTotal: 0,
  checkedRounds: 0,
  checkMsTotal: 0,
};

function load() {
  loadedFresh = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const x = migrate(JSON.parse(raw));
      if (isValid(x)) return x;
      storageOK = false;
    }
  } catch {
    storageOK = false;
  }
  loadedFresh = true;
  return initial();
}

function save() {
  reconcileAnimationTiming();
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    storageOK = true;
  } catch {
    storageOK = false;
  }
  updateSave();
}

function updateSave() {
  const el = $('saveStatus');
  el.classList.toggle('error', !storageOK);
  $('saveText').textContent = storageOK
    ? 'Progress saved locally'
    : 'Storage unavailable — export backup';
}
