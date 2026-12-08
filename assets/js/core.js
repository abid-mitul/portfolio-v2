// ─────────────────────────────────────────────────────────────
//  core.js — loads data from the Google Sheet (via Apps Script),
//  applies theme settings, builds nav + footer, then loads every
//  visible section from /sections/<id>.js in the Sheet's order.
//  A section whose file doesn't exist yet shows "Coming soon"
//  (or is skipped, if "Show coming-soon placeholders" is off).
// ─────────────────────────────────────────────────────────────
import { API_URL } from './config.js';
import { esc, bool, sectionHeader } from './utils.js';
import { renderNav } from '../../parts/nav.js';
import { renderFooter, setVisitorCount } from '../../parts/footer.js';

const CACHE_KEY = 'pf_data_v1';
const SYSTEM_FONTS = ['Georgia', 'Arial', 'Helvetica', 'Verdana', 'Times New Roman', 'system-ui', 'serif', 'sans-serif'];
let renderToken = 0;

// ── Data ──────────────────────────────────────────────────────
async function fetchData() {
  const res = await fetch(API_URL + '?action=data', { cache: 'no-store' });
  if (!res.ok) throw new Error('API ' + res.status);
  const data = await res.json();
  if (!data || !data.settings) throw new Error('Bad data');
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
  return data;
}

function cachedData() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch (e) { return null; }
}

// ── Theme ─────────────────────────────────────────────────────
function applyTheme(s) {
  const root = document.documentElement.style;
  const colors = {
    '--bg': s.colorBg, '--surface': s.colorSurface, '--soft': s.colorSoft,
    '--primary': s.colorPrimary, '--primary-dark': s.colorPrimaryDark,
    '--accent': s.colorAccent, '--text': s.colorText, '--muted': s.colorMuted,
    '--border': s.colorBorder
  };
  for (const [k, v] of Object.entries(colors)) {
    if (v && /^#[0-9a-f]{3,8}$/i.test(String(v).trim())) root.setProperty(k, String(v).trim());
  }
  if (Number(s.radius) >= 0) root.setProperty('--radius', Number(s.radius) + 'px');
  if (Number(s.baseFontSize) >= 12) root.setProperty('--base-size', Number(s.baseFontSize) + 'px');

  const fonts = [s.fontHeading, s.fontBody].filter(Boolean).map(f => String(f).trim());
  const google = [...new Set(fonts.filter(f => !SYSTEM_FONTS.includes(f) && /^[A-Za-z0-9 ]+$/.test(f)))];
  if (google.length) {
    const href = 'https://fonts.googleapis.com/css2?' +
      google.map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;500;600;700').join('&') + '&display=swap';
    let link = document.getElementById('pf-fonts');
    if (!link) { link = document.createElement('link'); link.id = 'pf-fonts'; link.rel = 'stylesheet'; document.head.appendChild(link); }
    if (link.href !== href) link.href = href;
  }
  if (s.fontHeading) root.setProperty('--font-heading', `"${s.fontHeading}", Georgia, serif`);
  if (s.fontBody) root.setProperty('--font-body', `"${s.fontBody}", system-ui, sans-serif`);

  if (s.siteTitle) document.title = s.siteTitle;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && s.metaDescription) meta.setAttribute('content', s.metaDescription);
  if (s.faviconUrl) document.getElementById('pf-favicon').href = s.faviconUrl;
}

// ── Sections ──────────────────────────────────────────────────
async function loadSectionModule(id) {
  try {
    return await import(new URL(`../../sections/${id}.js`, import.meta.url).href);
  } catch (e) {
    return null; // file not built yet
  }
}

async function renderSections(main, data, token) {
  const s = data.settings;
  const sections = (data.sections || []).filter(x => /^[a-z0-9-]+$/.test(x.id));
  const els = sections.map(sec => {
    const el = document.createElement('section');
    el.id = sec.id;
    el.className = 'pf-section';
    main.appendChild(el);
    return el;
  });

  await Promise.all(sections.map(async (sec, i) => {
    const el = els[i];
    const mod = await loadSectionModule(sec.id);
    if (token !== renderToken) return;
    if (mod && typeof mod.render === 'function') {
      try {
        await mod.render(el, sec, data);
      } catch (e) {
        console.error('Section failed:', sec.id, e);
        el.innerHTML = `<div class="pf-container">${sectionHeader(sec)}</div>`;
      }
    } else if (bool(s.showComingSoon)) {
      el.innerHTML = `<div class="pf-container">${sectionHeader(sec)}
        <div class="pf-coming">Coming soon</div></div>`;
    } else {
      el.remove();
    }
  }));
}

async function render(data) {
  const token = ++renderToken;
  applyTheme(data.settings || {});
  renderNav(document.getElementById('pf-nav'), data);
  renderFooter(document.getElementById('pf-footer'), data);
  const main = document.getElementById('pf-main');
  main.innerHTML = '';
  await renderSections(main, data, token);
  if (token === renderToken && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
}

// ── Visitor tracking (once per browser session) ───────────────
async function getCountry() {
  try {
    const r = await fetch('https://ipapi.co/json/');
    const j = await r.json();
    if (j && j.country_name) return j.country_name;
  } catch (e) {}
  try { return 'TZ: ' + Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ''; }
}

async function trackVisit() {
  try {
    if (sessionStorage.getItem('pf_visited')) return;
    sessionStorage.setItem('pf_visited', '1');
    const sid = Math.random().toString(36).slice(2, 10);
    const params = new URLSearchParams({
      action: 'visit',
      page: location.pathname + location.hash,
      country: await getCountry(),
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
      session: sid
    });
    const r = await fetch(API_URL + '?' + params.toString());
    const j = await r.json();
    if (j && j.total) setVisitorCount(j.total);
  } catch (e) { /* tracking must never break the site */ }
}

// ── Boot ──────────────────────────────────────────────────────
async function boot() {
  const main = document.getElementById('pf-main');
  if (!API_URL || API_URL.startsWith('PASTE_')) {
    main.innerHTML = `<div class="pf-container pf-setup">
      <h2>Almost there</h2>
      <p>Open <code>assets/js/config.js</code> and paste your public Apps Script Web App URL.</p></div>`;
    return;
  }

  const cached = cachedData();
  if (cached && cached.settings) {
    await render(cached);
    fetchData().then(fresh => {
      if (JSON.stringify(fresh) !== JSON.stringify(cached)) render(fresh);
    }).catch(() => {});
  } else {
    try {
      await render(await fetchData());
    } catch (e) {
      main.innerHTML = `<div class="pf-container pf-setup"><h2>Couldn't load the site</h2>
        <p>Please refresh in a moment.</p><p class="pf-small">${esc(e.message)}</p></div>`;
      return;
    }
  }
  trackVisit();
}

boot();
