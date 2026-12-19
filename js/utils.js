'use strict';

// Shared utilities and formatting
const $ = (id) => document.getElementById(id);
const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const money = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
const signed = (n) => (n > 0 ? '+' : '') + money(n),
  fmtCount = (n) => (n > 0 ? '+' : '') + n,
  esc = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const color = (n) => (n > 0 ? 'positive' : n < 0 ? 'negative' : '');
const clone = (x) => JSON.parse(JSON.stringify(x));
