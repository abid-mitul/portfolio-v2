// parts/nav.js — top navigation built from the Sheet's Sections tab.
import { esc, icon, bool, safeUrl, isExternal } from '../assets/js/utils.js';

let observer = null;

export function renderNav(el, data) {
  const s = data.settings || {};
  const sections = data.sections || [];

  const brand = s.logoUrl
    ? `<img src="${esc(s.logoUrl)}" alt="${esc(s.brandText || s.ownerName || 'Logo')}" class="pf-logo">`
    : '';
  const brandText = s.brandText ? `<span>${esc(s.brandText)}</span>` : '';

  const links = sections.map(sec =>
    `<a href="#${esc(sec.id)}" data-id="${esc(sec.id)}">${esc(sec.name)}</a>`).join('');

  const ctaUrl = safeUrl(s.navCtaUrl);
  const cta = bool(s.navCtaVisible) && s.navCtaLabel && ctaUrl
    ? `<a class="pf-btn pf-btn-sm" href="${esc(ctaUrl)}"${isExternal(ctaUrl) ? ' target="_blank" rel="noopener"' : ''}>
         ${icon(s.navCtaIcon)}<span>${esc(s.navCtaLabel)}</span></a>`
    : '';

  el.innerHTML = `
    <div class="pf-container pf-nav-inner">
      <a class="pf-brand" href="#${esc(sections[0]?.id || '')}">${brand}${brandText}</a>
      <nav class="pf-links" id="pf-links">${links}${cta ? `<span class="pf-nav-cta">${cta}</span>` : ''}</nav>
      <button class="pf-burger" aria-label="Open menu" aria-expanded="false">${icon('menu-2')}</button>
    </div>`;

  const burger = el.querySelector('.pf-burger');
  const menu = el.querySelector('#pf-links');
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
    burger.innerHTML = icon(open ? 'x' : 'menu-2');
  });
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) {
      menu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      burger.innerHTML = icon('menu-2');
    }
  });

  const onScroll = () => el.classList.toggle('scrolled', window.scrollY > 8);
  window.removeEventListener('scroll', el._pfScroll || (() => {}));
  el._pfScroll = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the section currently in view
  if (observer) observer.disconnect();
  observer = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        el.querySelectorAll('.pf-links a[data-id]').forEach(a =>
          a.classList.toggle('active', a.dataset.id === en.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  setTimeout(() => sections.forEach(sec => {
    const t = document.getElementById(sec.id);
    if (t) observer.observe(t);
  }), 300);
}
