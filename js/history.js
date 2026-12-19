'use strict';

// Missed hands and history

function archivedRoundVisible(m) {
  return !(
    m.session === s.sessionNo &&
    m.round === s.stats.rounds &&
    s.round?.phase === 'review' &&
    !$('reviewDetails').open
  );
}

function missedMark(id) {
  const m = s.missed.find((x) => missedID(x) === id);
  if (!m) return;
  m.reviewed = !m.reviewed;
  selectedMissed = id;
  save();
  renderMissedArchive();
}

function missedBody(m) {
  let h =
    '<div class="missed-meta">Final player cards: ' +
    esc(m.hand) +
    ' · Dealer: ' +
    esc(m.dealer) +
    ' · P&amp;L <strong class="' +
    color(m.net) +
    '">' +
    signed(m.net) +
    '</strong></div>';
  if (m.rules) h += '<div class="mini">' + esc(m.rules) + '</div>';
  if (m.decisions) {
    for (const d of m.decisions) {
      const ok = d.chosen === d.best;
      h +=
        '<div class="decision"><div class="headline"><span class="check ' +
        (!ok ? 'err' : '') +
        '">' +
        (ok ? '✓' : '×') +
        '</span><b>' +
        esc(d.label) +
        '</b></div><div>You chose <b>' +
        esc(actionName(d, d.chosen)) +
        '</b>' +
        (ok ? '' : ' · Correct: <b class="positive">' + esc(actionName(d, d.best)) + '</b>') +
        '</div><p>' +
        esc(d.reason) +
        '</p></div>';
    }
  } else {
    h +=
      '<p class="mini">This round was played before detailed missed-hand history was added. Its final cards and decision score were saved, but the original moves and explanations cannot be recovered.</p>';
  }
  h +=
    '<div class="missed-head"><span class="mini">' +
    (m.reviewed ? 'Reviewed' : 'Not yet reviewed') +
    '</span><button type="button" class="btn ghost small" data-mark-missed="' +
    missedID(m) +
    '">' +
    (m.reviewed ? 'Mark unreviewed' : 'Mark reviewed') +
    '</button></div>';
  return h;
}

function renderMissedArchive() {
  if (dealAnimation) return;
  const panel = $('missedDetails');
  if (!panel.open) {
    $('missedList').innerHTML = '';
    return;
  }
  const visible = s.missed.filter(archivedRoundVisible),
    filter = $('missedFilter').value || 'all',
    filtered = visible.filter(
      (m) => filter === 'all' || (filter === 'pending' ? !m.reviewed : m.reviewed),
    );
  const pending = visible.filter((m) => !m.reviewed).length,
    pages = Math.max(1, Math.ceil(filtered.length / MISSED_PAGE_SIZE));
  missedPage = Math.min(Math.max(0, missedPage), pages - 1);
  const page = filtered.slice(missedPage * MISSED_PAGE_SIZE, (missedPage + 1) * MISSED_PAGE_SIZE);
  let h =
    '<p class="archive-summary">' +
    visible.length +
    ' missed round' +
    (visible.length === 1 ? '' : 's') +
    ' · ' +
    pending +
    ' unreviewed · up to ' +
    MISSED_LIMIT +
    ' saved</p>';
  if (!filtered.length)
    h +=
      '<p class="mini">' +
      (visible.length ? 'No rounds match this filter.' : 'No visible missed hands yet.') +
      '</p>';
  else
    h +=
      '<div class="missed-list">' +
      page
        .map(
          (m) =>
            '<details class="missed-entry" data-missed-id="' +
            missedID(m) +
            '" ' +
            (selectedMissed === missedID(m) ? 'open' : '') +
            '><summary><span>Session ' +
            m.session +
            ' · Round #' +
            m.round +
            '</span> · ' +
            (m.total - m.correct) +
            ' missed <span class="archive-state">' +
            (m.reviewed ? 'Reviewed' : 'Unreviewed') +
            '</span></summary>' +
            missedBody(m) +
            '</details>',
        )
        .join('') +
      '</div>';
  if (pages > 1)
    h +=
      '<div class="missed-head"><button type="button" class="btn ghost small" data-archive-page="prev" ' +
      (missedPage === 0 ? 'disabled' : '') +
      '>Previous</button><span class="mini">Page ' +
      (missedPage + 1) +
      ' of ' +
      pages +
      '</span><button type="button" class="btn ghost small" data-archive-page="next" ' +
      (missedPage === pages - 1 ? 'disabled' : '') +
      '>Next</button></div>';
  h +=
    '<p class="mini timing-note">Latest round feedback stays hidden until you open its review or deal the next hand.</p>';
  $('missedList').innerHTML = h;
}

function openMissed(id) {
  if (!s.missed.some((m) => missedID(m) === id && archivedRoundVisible(m))) return;
  selectedMissed = id;
  $('missedFilter').value = 'all';
  missedPage = Math.floor(
    s.missed.filter(archivedRoundVisible).findIndex((m) => missedID(m) === id) / MISSED_PAGE_SIZE,
  );
  $('missedDetails').open = true;
  renderMissedArchive();
  $('missedArchive').scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}

function historyBetCell(h, hidden) {
  if (hidden) return '<td class="history-bet">Hidden</td>';
  const actual = Number.isFinite(h.bet) && h.bet > 0 ? h.bet : null,
    target = h.betEvaluation?.target;
  const actualText = actual === null ? '—' : money(actual);
  if (!Number.isFinite(target) || actual === null)
    return (
      '<td class="history-bet" title="Bet comparison unavailable for this older round">' +
      (Number.isFinite(target) ? money(target) : '—') +
      ' / ' +
      actualText +
      '</td>'
    );
  const match = actual === target,
    label = match
      ? 'Matches practice ramp'
      : actual < target
        ? 'Below practice ramp'
        : 'Above practice ramp';
  return (
    '<td class="history-bet ' +
    (match ? 'positive' : 'negative') +
    '" title="' +
    label +
    '" aria-label="Optimal bet ' +
    money(target) +
    ', actual bet ' +
    actualText +
    '. ' +
    label +
    '">' +
    money(target) +
    ' / ' +
    actualText +
    '</td>'
  );
}

function renderHistory() {
  if (dealAnimation) return;
  $('timingSummary').textContent =
    'Avg play ' +
    (s.stats.timedRounds ? duration(s.stats.playMsTotal / s.stats.timedRounds) : '—') +
    (s.countingEnabled
      ? ' · Avg to review ' +
        (s.stats.checkedRounds ? duration(s.stats.checkMsTotal / s.stats.checkedRounds) : '—')
      : '');
  if (!s.history.length) {
    $('history').innerHTML = '<p class="mini">Completed rounds appear here.</p>';
    return;
  }
  const revealed = $('reviewDetails').open,
    counting = s.countingEnabled;
  $('history').innerHTML =
    '<div class="history-scroll"><table' +
    (counting ? '' : ' class="no-count-columns"') +
    '><thead><tr><th>Round</th><th>Player cards</th><th>Decision grade</th>' +
    (counting ? '<th>Optimal / actual bet</th><th>Running / true</th>' : '<th>Actual bet</th>') +
    '<th>Play time</th>' +
    (counting ? '<th>To review</th>' : '') +
    '<th>P&amp;L</th></tr></thead><tbody>' +
    s.history
      .map((h) => {
        const hidden = h.round === s.stats.rounds && !revealed;
        return (
          '<tr><td>#' +
          esc(h.round) +
          (!hidden &&
          h.correct < h.total &&
          s.missed.some((m) => m.session === s.sessionNo && m.round === h.round)
            ? '<button type="button" class="archive-link" data-review-missed="' +
              s.sessionNo +
              ':' +
              h.round +
              '">Review mistake</button>'
            : '') +
          '</td><td title="Dealer: ' +
          esc(h.dealer) +
          '">' +
          esc(h.hand) +
          '</td><td class="' +
          (!hidden && h.total ? (h.correct === h.total ? 'positive' : 'negative') : '') +
          '">' +
          (hidden ? 'Hidden' : h.total ? esc(h.correct + '/' + h.total) : '—') +
          '</td>' +
          (counting
            ? historyBetCell(h, hidden) +
              '<td>' +
              (hidden
                ? 'Hidden'
                : esc(fmtCount(h.running)) +
                  ' / ' +
                  esc(fmtCount(Number(Number(h.trueCount).toFixed(1))))) +
              '</td>'
            : '<td class="history-bet">' +
              (Number.isFinite(h.bet) && h.bet > 0 ? money(h.bet) : '—') +
              '</td>') +
          '<td>' +
          formatTimed(h.playMs, h.timingPartial) +
          '</td>' +
          (counting ? '<td>' + formatTimed(h.toReviewMs, h.timingPartial) + '</td>' : '') +
          '<td class="' +
          color(h.net) +
          '">' +
          signed(Number(h.net)) +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table></div>';
}
