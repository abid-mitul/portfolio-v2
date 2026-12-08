// parts/footer.js — copyright, "Developed by", version and visitor counter.
import { esc, bool, safeUrl, isExternal } from '../assets/js/utils.js';

export function renderFooter(el, data) {
  const s = data.settings || {};
  const start = parseInt(s.copyrightStartYear, 10);
  const now = new Date().getFullYear();
  const years = start && now > start ? `${start}–${now}` : String(start || now);

  const devUrl = safeUrl(s.devByLink);
  const devName = devUrl
    ? `<a href="${esc(devUrl)}"${isExternal(devUrl) ? ' target="_blank" rel="noopener"' : ''}>${esc(s.devByName)}</a>`
    : esc(s.devByName);

  const visits = data.stats && data.stats.visits ? Number(data.stats.visits) : 0;

  el.innerHTML = `
    <div class="pf-container pf-footer-inner">
      <div class="pf-copy">© ${years} ${esc(s.copyrightName)}${s.copyrightSuffix ? '. ' + esc(s.copyrightSuffix) : ''}</div>
      ${s.devByName ? `<div class="pf-devby">${esc(s.devByLabel || 'Developed by')} ${devName}</div>` : ''}
      <div class="pf-meta">
        ${bool(s.showVisitorCounter) ? `<span class="pf-counter"><i class="ti ti-eye" aria-hidden="true"></i>
          ${esc(s.visitorCounterLabel || 'Visitors')}: <b id="pf-visits">${visits.toLocaleString()}</b></span>` : ''}
        ${bool(s.showVersion) && s.version ? `<span class="pf-version">${esc(s.version)}</span>` : ''}
      </div>
    </div>`;
}

export function setVisitorCount(n) {
  const b = document.getElementById('pf-visits');
  if (b) b.textContent = Number(n).toLocaleString();
}
