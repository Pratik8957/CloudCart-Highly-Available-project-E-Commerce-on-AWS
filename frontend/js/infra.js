'use strict';
const COLORS = ['primary', 'success', 'danger', 'warning', 'info', 'dark'];
const history = [];
const colorOf = new Map();

const badge = (id) => {
  if (!colorOf.has(id)) colorOf.set(id, COLORS[colorOf.size % COLORS.length]);
  return `<span class="badge text-bg-${colorOf.get(id)}">${escapeHtml(id)}</span>`;
};
const duration = (s) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s`;

async function requestInfo() {
  const started = performance.now();
  const entry = { time: new Date().toLocaleTimeString() };
  try {
    // The unique query string guarantees no cache can answer for the server.
    const info = await api(`/api/instance-info?t=${Date.now()}-${Math.random().toString(36).slice(2)}`);
    Object.assign(entry, info, { ok: true });
    $('#info-id').textContent = info.instanceId;
    $('#info-az').textContent = info.availabilityZone;
    $('#info-region').textContent = info.region;
    $('#info-host').textContent = info.hostname;
    $('#info-uptime').textContent = duration(info.appUptimeSeconds);
    $('#infra-error').classList.add('d-none');
  } catch (error) {
    entry.ok = false;
    entry.error = error.message;
    $('#infra-error').textContent = error.message;
    $('#infra-error').classList.remove('d-none');
    ['id', 'az', 'region', 'host', 'uptime'].forEach((k) => { $(`#info-${k}`).textContent = '-'; });
  }
  entry.latency = Math.round(performance.now() - started);
  history.push(entry);
  renderHistory();
}

function renderHistory() {
  $('#history').innerHTML = history.length ? history.map((e, i) => `
    <tr><td>${i + 1}</td><td>${escapeHtml(e.time)}</td>
      <td>${e.ok ? badge(e.instanceId) : '-'}</td><td>${escapeHtml(e.availabilityZone || '-')}</td>
      <td>${escapeHtml(e.hostname || '-')}</td>
      <td>${e.ok ? 'OK' : `<span class="text-danger">${escapeHtml(e.error)}</span>`}</td>
      <td>${e.latency} ms</td></tr>`).reverse().join('')
    : '<tr><td colspan="7" class="text-secondary">No requests yet.</td></tr>';

  const counts = {};
  history.filter((e) => e.ok).forEach((e) => { counts[e.instanceId] = (counts[e.instanceId] || 0) + 1; });
  $('#info-summary').innerHTML = Object.entries(counts)
    .map(([id, n]) => `${badge(id)} <span class="me-3">answered ${n} time${n > 1 ? 's' : ''}</span>`).join('');
}

async function withButtonsDisabled(task) {
  const buttons = ['#btn-refresh', '#btn-burst', '#btn-clear'].map($);
  buttons.forEach((b) => { b.disabled = true; });
  try { await task(); } finally { buttons.forEach((b) => { b.disabled = false; }); }
}

$('#btn-refresh').addEventListener('click', () => withButtonsDisabled(requestInfo));
$('#btn-burst').addEventListener('click', () => withButtonsDisabled(async () => {
  for (let i = 0; i < 10; i += 1) await requestInfo(); // one at a time, each a real request
}));
$('#btn-clear').addEventListener('click', () => { history.length = 0; renderHistory(); });

withButtonsDisabled(requestInfo);
