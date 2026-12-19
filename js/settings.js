'use strict';

// Settings and performance display

function readRules() {
  return {
    soft17: $('soft17').value,
    payout: $('payout').value,
    das: $('das').value === 'yes',
    surrender: $('surrenderRule').value === 'yes',
    double: $('doubleRule').value,
    maxHands: Number($('maxHands').value),
    insurance: $('insuranceRule').value === 'yes',
    peekRule: $('peekRule').value,
    penetration: $('penetration').value,
    dealStyle: $('dealStyle').value,
    dealPace: $('dealPace').value,
    burn: $('burnRule').value,
  };
}

function fillRules(r) {
  $('soft17').value = r.soft17;
  $('payout').value = r.payout;
  $('das').value = r.das ? 'yes' : 'no';
  $('surrenderRule').value = r.surrender ? 'yes' : 'no';
  $('doubleRule').value = r.double;
  $('maxHands').value = r.maxHands;
  $('insuranceRule').value = r.insurance ? 'yes' : 'no';
  $('peekRule').value = r.peekRule;
  $('penetration').value = r.penetration;
  $('dealStyle').value = r.dealStyle;
  $('dealPace').value = r.dealPace;
  $('burnRule').value = r.burn;
}

function renderRulePreview() {
  const chosen = readRules(),
    valid = validRules(chosen),
    pending = valid && Object.keys(DEFAULT_RULES).some((k) => chosen[k] !== s.rules[k]),
    rules = pending ? chosen : s.rules;
  const previewEdge = estimatePlayerEdge(s.decks, rules),
    appliedEdge = estimatePlayerEdge(s.decks, s.rules);
  $('ruleDraftStatus').hidden = !pending;
  $('rulesEdgeLabel').textContent =
    'Rules-based edge · ' +
    (pending ? 'preview' : 'next round') +
    ' · ' +
    s.decks +
    ' deck' +
    (s.decks === 1 ? '' : 's');
  $('rulesEdge').textContent = edgeText(previewEdge);
  $('rulesEdge').className = 'edge-rule-value ' + edgeColor(previewEdge);
  $('appliedEdgeNote').hidden = !pending;
  $('appliedEdgeNote').textContent = pending ? 'Currently applied: ' + edgeText(appliedEdge) : '';
}

function handleRuleDraftChange() {
  $('ruleNotice').textContent = '';
  renderRulePreview();
}

function handleRulesToggle() {
  if (!$('ruleSettings').open) {
    fillRules(s.rules);
    $('ruleNotice').textContent = '';
  }
  renderRulePreview();
}

function renderCountingSettings() {
  const enabled = s.countingEnabled;
  $('countingEnabled').checked = enabled;
  $('countingDescription').textContent = enabled
    ? 'Show Hi-Lo counts, count-adjusted edge, practice bet targets and count-related timing in reviews and history.'
    : 'Count feedback and count-related stats are hidden. Basic strategy and normal gameplay are unchanged. The shoe count and saved data are retained internally so you can turn counting back on anytime.';
  for (const id of ['historyCountTiming', 'historyCountNote', 'edgeCountNote'])
    $(id).hidden = !enabled;
}

function fillSettings() {
  $('startAmount').value = s.start;
  $('decks').value = s.decks;
  $('minBet').value = s.minBet;
  fillRules(s.rules);
  $('ruleNotice').textContent = '';
  renderRulePreview();
}

function setPerformanceVisibility(show) {
  $('accuracyMetric').hidden = !show;
  $('perfectMetric').hidden = !show;
  $('sessionMetrics').classList.toggle('performance-hidden', !show);
  $('performanceToggle').setAttribute('aria-pressed', String(show));
  $('performanceToggle').textContent = show ? 'Hide performance stats' : 'Show performance stats';
}
