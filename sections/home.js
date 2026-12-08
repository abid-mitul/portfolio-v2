// sections/home.js — hero: photo, greeting, name, rotating titles, intro,
// availability badge, highlight chips, action buttons and social icons.
// All content comes from the Sheet tabs: Home, Highlights, Buttons (section = home), Social.
import { esc, icon, bool, button, socialHref, isExternal, loadCss } from '../assets/js/utils.js';

loadCss(new URL('./home.css', import.meta.url).href);

export function render(el, sec, data) {
  const h = data.home || {};
  const s = data.settings || {};
  const lists = data.lists || {};
  const on = (key) => h[key] === undefined || h[key] === '' ? true : bool(h[key]);

  const layout = ['text-left', 'text-right', 'centered'].includes(h.layout) ? h.layout : 'text-left';
  const shape = ['rounded', 'circle', 'arch'].includes(h.photoShape) ? h.photoShape : 'rounded';
  const name = h.name || s.ownerName || '';
  const titles = String(h.titles || '').split('\n').map(t => t.trim()).filter(Boolean);
  const words = name.split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^md\.?$/i.test(w));
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() : '';

  el.classList.add('pf-home', `pf-home--${layout}`);
  el.classList.toggle('pf-home--full', on('fullHeight'));

  // ── Parts ───────────────────────────────────────────────
  const photo = on('showPhoto') ? `
    <div class="pf-home-photo pf-shape-${shape}">
      ${h.photoUrl
        ? `<img src="${esc(h.photoUrl)}" alt="${esc(name)}" loading="eager">`
        : `<span class="pf-initials">${esc(initials || '?')}</span>`}
    </div>` : '';

  const badge = on('badgeVisible') && h.badgeText
    ? `<div class="pf-badge">${icon(h.badgeIcon || 'circle-check')}<span>${esc(h.badgeText)}</span></div>` : '';

  let titleHtml = '';
  if (titles.length) {
    titleHtml = on('rotateTitles') && titles.length > 1
      ? `<p class="pf-titles" aria-label="${esc(titles.join(', '))}"><span class="pf-typed" aria-hidden="true"></span><span class="pf-caret" aria-hidden="true"></span></p>`
      : `<p class="pf-titles">${titles.map(esc).join(' <span class="pf-dot">·</span> ')}</p>`;
  }

  const highlights = on('showHighlights') ? (lists.highlights || []).filter(x => x.value || x.label) : [];
  const chips = highlights.length ? `<div class="pf-chips">${highlights.map(x =>
    `<span class="pf-chip">${icon(x.icon)}<b>${esc(x.value)}</b> ${esc(x.label)}</span>`).join('')}</div>` : '';

  const btns = on('showButtons') ? (lists.buttons || []).filter(b => (b.section || 'home') === 'home') : [];
  const buttonsHtml = btns.length ? `<div class="pf-actions">${btns.map(button).join('')}</div>` : '';

  const social = on('showSocial') ? (lists.social || []).filter(x => bool(x.showInHome) && socialHref(x)) : [];
  const socialHtml = social.length ? `<div class="pf-social">${social.map(x => {
    const href = socialHref(x);
    const ext = isExternal(href) ? ' target="_blank" rel="noopener"' : '';
    return `<a href="${esc(href)}"${ext} aria-label="${esc(x.name)}" title="${esc(x.name)}">${icon(x.icon || 'link')}</a>`;
  }).join('')}</div>` : '';

  el.innerHTML = `
    <div class="pf-container pf-home-grid">
      <div class="pf-home-text">
        ${badge}
        ${h.greeting ? `<p class="pf-greeting">${esc(h.greeting)}</p>` : ''}
        <h1 class="pf-name">${esc(name)}</h1>
        ${titleHtml}
        ${h.intro ? `<p class="pf-intro">${esc(h.intro)}</p>` : ''}
        ${chips}
        ${buttonsHtml}
        ${socialHtml}
      </div>
      ${photo}
    </div>`;

  if (on('rotateTitles') && titles.length > 1) typewriter(el, titles);
}

// Types each title, pauses, deletes, moves to the next. Stops if the section is re-rendered.
function typewriter(el, titles) {
  const target = el.querySelector('.pf-typed');
  if (!target) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    target.textContent = titles.join(' · ');
    return;
  }
  let i = 0, pos = 0, deleting = false;
  const tick = () => {
    if (!target.isConnected) return;
    const word = titles[i];
    pos += deleting ? -1 : 1;
    target.textContent = word.slice(0, pos);
    let delay = deleting ? 35 : 75;
    if (!deleting && pos === word.length) { deleting = true; delay = 1600; }
    else if (deleting && pos === 0) { deleting = false; i = (i + 1) % titles.length; delay = 350; }
    setTimeout(tick, delay);
  };
  tick();
}
