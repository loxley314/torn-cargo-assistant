'use strict';

/* ============================================================
   Calculadora de islas privadas (PI) + navegación por pestañas.

   Datos del wiki de Torn (Property):
   - Upkeep base de una isla privada: $100.000 al día
   - Alquiler máximo: 100 días, pagado por adelantado
   - Lingerie 7★ exime del upkeep y de los sueldos del staff
   ============================================================ */

(() => {
  /* ------------------------------ datos ------------------------------ */

  const UPKEEP = 100000;
  const MAX_DAYS = 100;
  const DEFAULT_DAYS = 90;
  const BASE_HAPPY = 2000;   // happy de una isla sin upgrades (todas: 4.225)
  const MAX_BASE_HAPPY = 4225;

  const PI_KEY = 'torn-cargo-assistant:pi:v1';
  const TAB_KEY = 'torn-cargo-assistant:tab';

  const STAFF = {
    maid: {
      selectId: 'piMaid',
      labelKey: 'pi.staff.maid',
      tiers: [
        { n: 0, cost: 0, happy: 0 },
        { n: 1, cost: 5000, happy: 50 },
        { n: 2, cost: 10000, happy: 75 },
        { n: 3, cost: 15000, happy: 85 },
        { n: 5, cost: 25000, happy: 100 },
      ],
    },
    butler: {
      selectId: 'piButler',
      labelKey: 'pi.staff.butler',
      tiers: [
        { n: 0, cost: 0, happy: 0 },
        { n: 1, cost: 7000, happy: 75 },
        { n: 2, cost: 15000, happy: 100 },
        { n: 3, cost: 22500, happy: 125 },
      ],
    },
    guard: {
      selectId: 'piGuard',
      labelKey: 'pi.staff.guard',
      tiers: [
        { n: 0, cost: 0, happy: 0 },
        { n: 1, cost: 15000, happy: 100 },
        { n: 2, cost: 30000, happy: 150 },
        { n: 3, cost: 45000, happy: 200 },
        { n: 5, cost: 75000, happy: 300 },
        { n: 10, cost: 150000, happy: 500 },
      ],
    },
  };

  const EXTRA = {
    doctor: { labelKey: 'pi.staff.doctor', cost: 25000, happy: 25 },
    pilot: { labelKey: 'pi.staff.pilot', cost: 30000, happy: 50 },
  };

  const STAFF_KEYS = Object.keys(STAFF);
  const EXTRA_KEYS = Object.keys(EXTRA);

  /* ----------------------------- helpers ----------------------------- */

  const el = (sel, root = document) => root.querySelector(sel);
  const els = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

  const money = (n) =>
    n == null || !Number.isFinite(n) ? '—' : `$${Math.round(n).toLocaleString('en-US')}`;

  const count = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');

  // coste por punto de happy de un tramo: null si no cuesta nada o no da happy
  const perHappy = (cost, happy) =>
    Number.isFinite(cost) && happy > 0 ? Math.round(cost / happy) : null;

  function toNumber(raw) {
    if (raw == null) return null;
    const s = String(raw).replace(/[\s,]/g, '');
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function clampDays(raw) {
    const n = Math.round(toNumber(raw) ?? DEFAULT_DAYS);
    if (!Number.isFinite(n)) return DEFAULT_DAYS;
    return Math.min(MAX_DAYS, Math.max(1, n));
  }

  function clampShare(raw) {
    const n = Math.round(toNumber(raw) ?? 50);
    if (!Number.isFinite(n)) return 50;
    return Math.min(100, Math.max(0, n));
  }

  function clampHappy(raw) {
    const n = Math.round(toNumber(raw) ?? BASE_HAPPY);
    if (!Number.isFinite(n)) return BASE_HAPPY;
    return Math.min(MAX_BASE_HAPPY, Math.max(0, n));
  }

  function tierOf(key, value) {
    const tiers = STAFF[key].tiers;
    return tiers.find((tier) => tier.n === Number(value)) || tiers[0];
  }

  /* ------------------------------ estado ------------------------------ */

  const state = {
    rentMode: 'total',   // 'total' = coste del contrato · 'daily' = coste por día
    rent: '',            // se guarda como texto: es lo que hay en el input
    days: String(DEFAULT_DAYS),
    staff: { maid: 0, butler: 0, guard: 0 },
    doctor: false,
    pilot: false,
    happyBase: String(BASE_HAPPY),
    waive: false,
    splitOn: false,
    payRent: 'me',       // 'me' | 'partner'
    payUpkeep: 'me',
    share: '50',         // % del gasto que te toca a ti
  };

  const PAYEES = ['me', 'partner'];

  function loadState() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(PI_KEY) || 'null');
    } catch {
      saved = null;
    }
    applyState(saved);
  }

  function applyState(saved) {
    if (!saved || typeof saved !== 'object') return;

    if (saved.rentMode === 'daily' || saved.rentMode === 'total') state.rentMode = saved.rentMode;
    if (typeof saved.rent === 'string' || typeof saved.rent === 'number') {
      state.rent = String(saved.rent);
    }
    if (saved.days != null) state.days = String(clampDays(saved.days));
    if (saved.staff && typeof saved.staff === 'object') {
      for (const key of STAFF_KEYS) state.staff[key] = tierOf(key, saved.staff[key]).n;
    }
    state.doctor = !!saved.doctor;
    state.pilot = !!saved.pilot;
    if (saved.happyBase != null) state.happyBase = String(clampHappy(saved.happyBase));
    state.waive = !!saved.waive;
    state.splitOn = !!saved.splitOn;
    if (PAYEES.includes(saved.payRent)) state.payRent = saved.payRent;
    if (PAYEES.includes(saved.payUpkeep)) state.payUpkeep = saved.payUpkeep;
    if (saved.share != null) state.share = String(clampShare(saved.share));
  }

  function saveState() {
    if (sharedView) return; // un enlace compartido no pisa la config del que lo abre
    try {
      localStorage.setItem(PI_KEY, JSON.stringify(state));
    } catch { /* ignorar */ }
  }

  /* ---------------------------- compartir ---------------------------- */

  const SHARE_PARAM = 'pi';
  const shareUi = { copied: false, manual: '' };
  let sharedView = false;

  // estado → texto corto para la URL (JSON en base64url)
  function encodeShare() {
    const payload = {
      v: 1,
      m: state.rentMode,
      r: state.rent,
      d: state.days,
      k: [state.staff.maid, state.staff.butler, state.staff.guard],
      x: [state.doctor ? 1 : 0, state.pilot ? 1 : 0],
      h: state.happyBase,
      w: state.waive ? 1 : 0,
      o: state.splitOn ? 1 : 0,
      pr: state.payRent,
      pu: state.payUpkeep,
      sh: state.share,
    };
    try {
      return btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch {
      return '';
    }
  }

  // texto de la URL → objeto con la misma forma que lo guardado en localStorage
  function decodeShare(raw) {
    try {
      const b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
      const data = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
      if (!data || data.v !== 1 || !Array.isArray(data.k) || !Array.isArray(data.x)) return null;
      return {
        rentMode: data.m,
        rent: data.r,
        days: data.d,
        staff: { maid: data.k[0], butler: data.k[1], guard: data.k[2] },
        doctor: !!data.x[0],
        pilot: !!data.x[1],
        happyBase: data.h,
        waive: !!data.w,
        splitOn: !!data.o,
        payRent: data.pr,
        payUpkeep: data.pu,
        share: data.sh,
      };
    } catch {
      return null;
    }
  }

  function shareUrl() {
    const base = location.protocol === 'file:'
      ? location.href.split(/[?#]/)[0]
      : `${location.origin}${location.pathname}`;
    return `${base}?${SHARE_PARAM}=${encodeShare()}#pi`;
  }

  function loadSharedFromUrl() {
    let raw = '';
    try {
      raw = new URLSearchParams(location.search).get(SHARE_PARAM) || '';
    } catch {
      raw = '';
    }
    if (!raw) return false;
    const saved = decodeShare(raw);
    if (!saved) return false;
    applyState(saved);
    return true;
  }

  function copyText(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }

  async function onShareClick() {
    shareUi.copied = false;
    shareUi.manual = '';
    const url = shareUrl();
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) ok = copyText(url);

    if (ok) {
      shareUi.copied = true;
    } else {
      shareUi.manual = url; // sin portapapeles: se muestra para copiarlo a mano
    }
    renderShare();
  }

  function markUserEdit() {
    if (!sharedView) return;
    sharedView = false;
    renderShare();
  }

  function renderShare() {
    const status = el('#piShareStatus');
    if (!status) return;

    if (shareUi.manual) {
      status.innerHTML = `${escapeHtml(t('pi.share.manual'))} <input class="pi-share-url" id="piShareUrl" readonly value="${escapeHtml(shareUi.manual)}">`;
      const input = el('#piShareUrl');
      if (input && document.activeElement !== input) {
        input.focus();
        input.select();
      }
      return;
    }
    if (shareUi.copied) {
      status.textContent = t('pi.share.copied');
      return;
    }
    status.textContent = sharedView ? t('pi.share.viewing') : '';
  }

  /* ---------------------------- cálculo ----------------------------- */

  function calc() {
    const days = clampDays(state.days);
    const happyBase = clampHappy(state.happyBase);

    const rentInput = toNumber(state.rent);
    const rentTotal = rentInput == null
      ? null
      : state.rentMode === 'daily' ? rentInput * days : rentInput;
    const rentDaily = rentTotal == null ? null : rentTotal / days;

    const lines = [
      { name: t('pi.breakdown.baseHappy'), qty: 1, happy: happyBase, cost: null },
      { name: t('pi.breakdown.base'), qty: 1, happy: 0, cost: UPKEEP },
    ];
    let staffCost = 0;
    let happy = 0;

    for (const key of STAFF_KEYS) {
      const tier = tierOf(key, state.staff[key]);
      if (!tier.n) continue;
      staffCost += tier.cost;
      happy += tier.happy;
      lines.push({ name: t(STAFF[key].labelKey), qty: tier.n, happy: tier.happy, cost: tier.cost });
    }

    for (const key of EXTRA_KEYS) {
      if (!state[key]) continue;
      const cfg = EXTRA[key];
      staffCost += cfg.cost;
      happy += cfg.happy;
      lines.push({ name: t(cfg.labelKey), qty: 1, happy: cfg.happy, cost: cfg.cost });
    }

    const upkeepRaw = UPKEEP + staffCost;
    const upkeep = state.waive ? 0 : upkeepRaw;
    const rent = rentDaily == null ? 0 : rentDaily;

    return {
      days,
      lines,
      staffCost,
      happy,
      happyBase,
      happyTotal: happyBase + happy,
      upkeepRaw,
      upkeep,
      rentTotal,
      rentDaily,
      hasRent: rentDaily != null,
      daily: rent + upkeep,
      total: rent * days + upkeep * days,
    };
  }

  /* --------------------------- cálculo: reparto --------------------------- */

  function splitOf(model) {
    const share = clampShare(state.share);
    const rentTotal = model.hasRent ? model.rentTotal : 0;
    const upkeepTotal = model.upkeep * model.days;
    const total = rentTotal + upkeepTotal;

    const rentByMe = state.payRent === 'me' ? rentTotal : 0;
    const upkeepByMe = state.payUpkeep === 'me' ? upkeepTotal : 0;
    const paidMe = rentByMe + upkeepByMe;
    const paidPartner = total - paidMe;

    const fairMe = (total * share) / 100;
    const fairPartner = total - fairMe;

    // > 0 → la pareja te debe · < 0 → tú le debes a ella
    const balance = Math.round(paidMe - fairMe);

    return {
      share,
      rest: 100 - share,
      rentTotal,
      upkeepTotal,
      total,
      rentByMe,
      rentByPartner: rentTotal - rentByMe,
      upkeepByMe,
      upkeepByPartner: upkeepTotal - upkeepByMe,
      paidMe,
      paidPartner,
      fairMe,
      fairPartner,
      balance,
      perDay: model.days ? balance / model.days : 0,
    };
  }

  const signed = (n) => {
    const v = Math.round(n);
    if (!v) return '—';
    return `${v > 0 ? '+' : '−'}${money(Math.abs(v))}`;
  };

  /* --------------------------- render: reparto --------------------------- */

  function renderSplit(model) {
    const card = el('#piSplit');
    const title = el('#piSplitTitle');
    if (!card) return;

    if (!state.splitOn) {
      card.hidden = true;
      card.innerHTML = '';
      if (title) title.hidden = true;
      return;
    }

    const s = splitOf(model);
    const settled = !s.balance;
    const noCosts = s.total <= 0;

    card.hidden = false;
    if (title) title.hidden = false;

    const words = noCosts
      ? t('pi.split.noCosts')
      : settled
        ? t('pi.split.even')
        : s.balance > 0
          ? t('pi.split.owesYou')
          : t('pi.split.youOwe');

    const tone = noCosts || settled ? '' : s.balance > 0 ? ' is-pos' : ' is-neg';
    const meCls = settled ? '' : s.balance > 0 ? 'pi-pos' : 'pi-neg';
    const partnerCls = settled ? '' : s.balance > 0 ? 'pi-neg' : 'pi-pos';

    const rentRow = model.hasRent
      ? `<tr>
            <td>${escapeHtml(t('pi.table.rent'))}</td>
            <td class="num">${money(s.rentByMe)}</td>
            <td class="num">${money(s.rentByPartner)}</td>
          </tr>`
      : '';

    const notes = [t('pi.split.note')];
    if (!model.hasRent) notes.push(t('pi.split.noteNoRent'));
    if (!settled && !noCosts) notes.unshift(t('pi.split.perDay', { amount: money(Math.abs(s.perDay)) }));

    card.innerHTML = `
      <div class="pi-settle${tone}">
        <div class="hero-label">${escapeHtml(t('pi.split.heroLabel'))}</div>
        <div class="pi-daily">${noCosts || settled ? '—' : money(Math.abs(s.balance))}</div>
        <div class="pi-split">${escapeHtml(words)}</div>
        <div class="pi-split">${escapeHtml(t('pi.split.sub', {
          share: s.share,
          total: money(s.total),
          days: model.days,
        }))}</div>
      </div>

      <div class="table-wrap">
        <table class="cycles pi-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('pi.split.concept'))}</th>
              <th class="num">${escapeHtml(t('pi.split.you'))}</th>
              <th class="num">${escapeHtml(t('pi.split.partner'))}</th>
            </tr>
          </thead>
          <tbody>
            ${rentRow}
            <tr>
              <td>${escapeHtml(t('pi.table.maint'))}</td>
              <td class="num">${money(s.upkeepByMe)}</td>
              <td class="num">${money(s.upkeepByPartner)}</td>
            </tr>
            <tr class="is-total">
              <td>${escapeHtml(t('pi.split.paid'))}</td>
              <td class="num">${money(s.paidMe)}</td>
              <td class="num">${money(s.paidPartner)}</td>
            </tr>
            <tr>
              <td>${escapeHtml(t('pi.split.fair', { share: s.share, rest: s.rest }))}</td>
              <td class="num">${money(s.fairMe)}</td>
              <td class="num">${money(s.fairPartner)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td>${escapeHtml(t('pi.split.adjust'))}</td>
              <td class="num ${meCls}">${signed(s.balance)}</td>
              <td class="num ${partnerCls}">${signed(-s.balance)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p class="hint">${notes.join(' ')}</p>`;
  }

  /* --------------------------- render: resumen --------------------------- */

  function renderSummary(model) {
    const box = el('#piSummary');
    if (!box) return;

    const rows = [
      { label: t('pi.table.rent'), day: model.rentDaily, period: model.rentTotal },
      { label: t('pi.table.maint'), day: model.upkeep, period: model.upkeep * model.days },
      { label: t('pi.table.total'), day: model.daily, period: model.total, total: true },
    ];

    const rowHtml = rows
      .map((row) => `
          <tr${row.total ? ' class="is-total"' : ''}>
            <td>${escapeHtml(row.label)}</td>
            <td class="num">${money(row.day)}</td>
            <td class="num col-week">${row.day == null ? '—' : money(row.day * 7)}</td>
            <td class="num">${money(row.period)}</td>
          </tr>`)
      .join('');

    box.innerHTML = `
      <div class="pi-hero">
        <div class="hero-label">${escapeHtml(t('pi.summary.daily'))}</div>
        <div class="pi-daily">${money(model.daily)}</div>
        <div class="pi-split">${escapeHtml(model.hasRent
          ? t('pi.summary.split', { rent: money(model.rentDaily), maint: money(model.upkeep) })
          : t('pi.summary.splitNoRent', { maint: money(model.upkeep) }))}</div>
      </div>

      <dl class="stats">
        <div>
          <dt>${escapeHtml(t('pi.summary.rentDay'))}</dt>
          <dd${model.hasRent ? '' : ' class="na"'}>${model.hasRent ? money(model.rentDaily) : '—'}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('pi.summary.maintDay'))}</dt>
          <dd>${money(model.upkeep)}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('pi.summary.rentTotal'))}</dt>
          <dd${model.hasRent ? '' : ' class="na"'}>${model.hasRent ? money(model.rentTotal) : '—'}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('pi.summary.maintTotal'))}</dt>
          <dd>${money(model.upkeep * model.days)}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('pi.summary.happyTotal'))}</dt>
          <dd>${count(model.happyTotal)}</dd>
        </div>
      </dl>

      <div class="table-wrap">
        <table class="cycles pi-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('pi.table.concept'))}</th>
              <th class="num">${escapeHtml(t('pi.table.perDay'))}</th>
              <th class="num col-week">${escapeHtml(t('pi.table.perWeek'))}</th>
              <th class="num">${escapeHtml(t('pi.table.period', { days: model.days }))}</th>
            </tr>
          </thead>
          <tbody>${rowHtml}</tbody>
        </table>
      </div>

      <p class="hint">${model.hasRent
        ? t('pi.summary.note', {
          days: model.days,
          rent: money(model.rentTotal),
          maint: money(model.upkeep * model.days),
        })
        : t('pi.summary.noteNoRent', {
          days: model.days,
          maint: money(model.upkeep * model.days),
        })}</p>`;
  }

  /* -------------------------- render: desglose -------------------------- */

  function renderBreakdown(model) {
    const box = el('#piBreakdown');
    if (!box) return;

    const body = model.lines
      .map((line) => `
          <tr>
            <td>${escapeHtml(line.name)}</td>
            <td class="num">${line.qty}</td>
            <td class="num">${line.happy ? `+${count(line.happy)}` : '—'}</td>
            <td class="num">${money(line.cost)}</td>
            <td class="num">${money(perHappy(line.cost, line.happy))}</td>
          </tr>`)
      .join('');

    const totalCell = state.waive
      ? `<span class="pi-was">${money(model.upkeepRaw)}</span>${money(0)}`
      : money(model.upkeepRaw);

    const note = state.waive
      ? `<p class="hint">${t('pi.breakdown.waived')}</p>`
      : model.staffCost
        ? ''
        : `<p class="hint">${escapeHtml(t('pi.breakdown.empty'))}</p>`;

    box.innerHTML = `
      <div class="table-wrap">
        <table class="cycles pi-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('pi.breakdown.service'))}</th>
              <th class="num">${escapeHtml(t('pi.breakdown.qty'))}</th>
              <th class="num">${escapeHtml(t('pi.breakdown.happy'))}</th>
              <th class="num">${escapeHtml(t('pi.breakdown.cost'))}</th>
              <th class="num">${escapeHtml(t('pi.breakdown.perHappy'))}</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
          <tfoot>
            <tr>
              <td>${escapeHtml(t('pi.breakdown.total'))}</td>
              <td class="num"></td>
              <td class="num">${model.happyTotal ? `+${count(model.happyTotal)}` : '—'}</td>
              <td class="num">${totalCell}</td>
              <td class="num"></td>
            </tr>
          </tfoot>
        </table>
      </div>
      ${note}`;
  }

  /* --------------------------- render: resto --------------------------- */

  function syncRentInputs() {
    const rent = el('#piRent');
    const days = el('#piDays');
    const label = el('#piRentLabel');
    if (rent && rent.value !== state.rent) rent.value = state.rent;
    if (days && days.value !== state.days) days.value = state.days;
    if (label) {
      const key = state.rentMode === 'daily' ? 'pi.rent.daily' : 'pi.rent.total';
      label.dataset.i18n = key;
      label.textContent = t(key);
    }
    const modeBox = el('#piRentModeSwitch');
    if (modeBox) {
      for (const btn of els('.tier-btn', modeBox)) {
        btn.setAttribute('aria-checked', btn.dataset.mode === state.rentMode ? 'true' : 'false');
      }
    }
  }

  function syncControls() {
    for (const key of STAFF_KEYS) {
      const select = el(`#${STAFF[key].selectId}`);
      if (select) select.value = String(state.staff[key]);
    }
    for (const key of EXTRA_KEYS) {
      const box = el(`#pi${key.charAt(0).toUpperCase()}${key.slice(1)}`);
      if (box) box.checked = !!state[key];
    }
    const waive = el('#piWaive');
    if (waive) waive.checked = state.waive;
    const happyBase = el('#piBaseHappy');
    if (happyBase && happyBase.value !== state.happyBase) happyBase.value = state.happyBase;

    const splitOn = el('#piSplitOn');
    if (splitOn) splitOn.checked = state.splitOn;
    const payRent = el('#piPayRent');
    if (payRent) payRent.value = state.payRent;
    const payUpkeep = el('#piPayUpkeep');
    if (payUpkeep) payUpkeep.value = state.payUpkeep;
    const share = el('#piShare');
    if (share && share.value !== state.share) share.value = state.share;
    syncSplitControls();
  }

  function syncSplitControls() {
    for (const node of els('#piPayRent, #piPayUpkeep, #piShare')) node.disabled = !state.splitOn;
  }

  function renderHints(model) {
    const rentHint = el('#piRentHint');
    if (rentHint) {
      const max = MAX_DAYS;
      const period = t('pi.rent.hint', { max });
      if (!model.hasRent) {
        rentHint.innerHTML = `${escapeHtml(t('pi.rent.empty'))} ${period}`;
      } else {
        const detail = state.rentMode === 'daily'
          ? t('pi.rent.totalEq', { total: money(model.rentTotal), days: model.days })
          : t('pi.rent.perDay', { daily: money(model.rentDaily) });
        rentHint.innerHTML = `${detail} · ${period}`;
      }
    }

    const baseHint = el('#piStaffBaseHint');
    if (baseHint) baseHint.innerHTML = t('pi.staff.baseHint', { upkeep: money(UPKEEP) });

    const waiveHint = el('#piWaiveHint');
    if (waiveHint) waiveHint.innerHTML = state.waive ? t('pi.waiveHint') : '';

    // coste por punto de happy del tramo elegido en cada select
    for (const key of STAFF_KEYS) {
      const node = el(`#${STAFF[key].selectId}Rate`);
      if (!node) continue;
      const tier = tierOf(key, state.staff[key]);
      node.textContent = tier.happy > 0
        ? t('pi.staff.rateOnly', { ratio: money(perHappy(tier.cost, tier.happy)) })
        : '';
    }

    // coste por punto de happy de los servicios de casilla (médico, piloto)
    for (const key of EXTRA_KEYS) {
      const node = el(`#pi${key.charAt(0).toUpperCase()}${key.slice(1)}Rate`);
      if (!node) continue;
      const cfg = EXTRA[key];
      node.textContent = t('pi.staff.rate', {
        cost: money(cfg.cost),
        happy: cfg.happy,
        ratio: money(perHappy(cfg.cost, cfg.happy)),
      });
    }

    const splitHint = el('#piSplitHint');
    if (splitHint) {
      if (!state.splitOn) {
        splitHint.innerHTML = '';
      } else {
        const s = splitOf(model);
        const parts = [t('pi.split.hint', {
          share: s.share,
          rest: s.rest,
          me: money(s.fairMe),
          partner: money(s.fairPartner),
        })];
        if (!model.hasRent) parts.push(t('pi.split.noteNoRent'));
        splitHint.innerHTML = parts.join(' ');
      }
    }
  }

  function render() {
    const model = calc();
    renderSummary(model);
    renderSplit(model);
    renderBreakdown(model);
    renderHints(model);
    syncRentInputs();
  }

  /* ------------------------- construir controles ------------------------- */

  function buildRentMode() {
    const box = el('#piRentModeSwitch');
    if (!box) return null;
    box.innerHTML = [
      { mode: 'total', key: 'pi.rent.modeTotal' },
      { mode: 'daily', key: 'pi.rent.modeDaily' },
    ]
      .map((opt) => `<button type="button" class="tier-btn" role="radio" data-mode="${opt.mode}"
        aria-checked="${state.rentMode === opt.mode}">${escapeHtml(t(opt.key))}</button>`)
      .join('');
    return box;
  }

  function buildStaffOptions() {
    for (const key of STAFF_KEYS) {
      const select = el(`#${STAFF[key].selectId}`);
      if (!select) continue;
      select.innerHTML = STAFF[key].tiers
        .map((tier) => {
          const label = tier.n
            ? t('pi.staff.option', { n: tier.n, cost: money(tier.cost), happy: tier.happy })
            : t('pi.staff.none');
          return `<option value="${tier.n}">${escapeHtml(label)}</option>`;
        })
        .join('');
      select.value = String(state.staff[key]);
    }
  }

  /* ------------------------------ eventos ------------------------------ */

  function bindEvents() {
    const form = el('#piForm');
    if (!form) return;

    form.addEventListener('input', (ev) => {
      const target = ev.target;
      markUserEdit(); // en cuanto editas, el cálculo pasa a ser tuyo
      if (target.id === 'piRent') {
        state.rent = target.value;
        saveState();
        render();
      } else if (target.id === 'piDays') {
        state.days = target.value;
        saveState();
        render();
      } else if (target.id === 'piShare') {
        state.share = target.value;
        saveState();
        render();
      } else if (target.id === 'piBaseHappy') {
        state.happyBase = target.value;
        saveState();
        render();
      }
    });

    form.addEventListener('change', (ev) => {
      const target = ev.target;
      markUserEdit(); // en cuanto editas, el cálculo pasa a ser tuyo

      if (target.id === 'piPayRent' || target.id === 'piPayUpkeep') {
        const value = target.value === 'partner' ? 'partner' : 'me';
        state[target.id === 'piPayRent' ? 'payRent' : 'payUpkeep'] = value;
        saveState();
        render();
        return;
      }

      if (target.id === 'piSplitOn') {
        state.splitOn = target.checked;
        syncSplitControls();
        saveState();
        render();
        return;
      }

      if (target.id === 'piShare') {
        const share = clampShare(target.value);
        state.share = String(share);
        target.value = share;
        saveState();
        render();
        return;
      }

      if (target.id === 'piBaseHappy') {
        const happyBase = clampHappy(target.value);
        state.happyBase = String(happyBase);
        target.value = happyBase;
        saveState();
        render();
        return;
      }

      if (target.tagName === 'SELECT') {
        const key = STAFF_KEYS.find((name) => STAFF[name].selectId === target.id);
        if (!key) return;
        state.staff[key] = tierOf(key, target.value).n;
        saveState();
        render();
        return;
      }

      if (target.id === 'piDays') {
        const days = clampDays(target.value);
        state.days = String(days);
        target.value = days;
        saveState();
        render();
        return;
      }

      if (target.id === 'piDoctor' || target.id === 'piPilot') {
        state[target.id === 'piDoctor' ? 'doctor' : 'pilot'] = target.checked;
        saveState();
        render();
        return;
      }

      if (target.id === 'piWaive') {
        state.waive = target.checked;
        saveState();
        render();
      }
    });

    const modeBox = el('#piRentModeSwitch');
    if (modeBox) {
      modeBox.addEventListener('click', (ev) => {
        const btn = ev.target.closest('.tier-btn');
        if (!btn) return;
        markUserEdit();
        state.rentMode = btn.dataset.mode === 'daily' ? 'daily' : 'total';
        saveState();
        render();
      });
    }

    const shareBtn = el('#piShareBtn');
    if (shareBtn) shareBtn.addEventListener('click', onShareClick);
  }

  /* ------------------------------ pestañas ------------------------------ */

  function setTab(name, { focus = false } = {}) {
    const tabs = els('.tab');
    if (!tabs.length) return;
    const active = tabs.some((btn) => btn.dataset.tab === name) ? name : 'travel';

    for (const btn of tabs) {
      const on = btn.dataset.tab === active;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
    }
    for (const panel of els('.tab-panel')) {
      panel.hidden = panel.id !== `panel-${active}`;
    }

    try {
      localStorage.setItem(TAB_KEY, active);
    } catch { /* ignorar */ }
    try {
      history.replaceState(null, '', active === 'pi'
        ? `${location.pathname}${location.search}#pi`
        : `${location.pathname}${location.search}`);
    } catch { /* ignorar */ }
  }

  function initTabs() {
    const tabs = els('.tab');
    if (!tabs.length) return;

    for (const btn of tabs) {
      btn.addEventListener('click', () => setTab(btn.dataset.tab));
      btn.addEventListener('keydown', (ev) => {
        const index = tabs.indexOf(btn);
        let next = null;
        if (ev.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
        else if (ev.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
        else if (ev.key === 'Home') next = tabs[0];
        else if (ev.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        ev.preventDefault();
        setTab(next.dataset.tab, { focus: true });
      });
    }

    let saved = null;
    try {
      saved = localStorage.getItem(TAB_KEY);
    } catch { /* ignorar */ }

    setTab(location.hash === '#pi' || saved === 'pi' ? 'pi' : 'travel');
  }

  /* ------------------------------- init ------------------------------- */

  function init() {
    initTabs();
    if (!el('#piForm')) return;

    loadState();
    sharedView = loadSharedFromUrl();
    buildRentMode();
    buildStaffOptions();
    syncControls();
    bindEvents();
    if (sharedView) setTab('pi');
    render();
    renderShare();

    document.addEventListener('langchange', () => {
      buildRentMode();
      buildStaffOptions();
      syncControls();
      render();
      renderShare();
    });
  }

  init();
})();
