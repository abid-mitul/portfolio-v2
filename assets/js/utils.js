// Shared helpers used by core, parts and sections.

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Tabler icon by name ("home", "ti-home" or "ti ti-home" all work)
export function icon(name, cls = '') {
  if (!name) return '';
  const n = String(name).trim().replace(/^ti\s+/, '').replace(/^ti-/, '');
  if (!/^[a-z0-9-]+$/.test(n)) return '';
  return `<i class="ti ti-${n} ${esc(cls)}" aria-hidden="true"></i>`;
}

export function bool(v) {
  return v === true || v === 'TRUE' || v === 'true' || v === 1 || v === '1' || v === 'yes';
}

// Only allow http(s), mailto, tel, relative and #anchor links
export function safeUrl(u) {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return 'https://' + s;
  return '';
}

export function isExternal(u) {
  return /^https?:/i.test(u) && !u.startsWith(location.origin);
}

// Standard section header (title from the Sheet's Sections tab)
export function sectionHeader(sec) {
  return `
    <div class="pf-section-head">
      ${sec.icon ? `<span class="pf-section-icon">${icon(sec.icon)}</span>` : ''}
      <h2>${esc(sec.name)}</h2>
      ${sec.subtitle ? `<p class="pf-section-sub">${esc(sec.subtitle)}</p>` : ''}
    </div>`;
}

// Button from a settings-like object: {label, url, icon, style}
export function button(b) {
  const url = safeUrl(b.url);
  if (!b.label || !url) return '';
  const ext = isExternal(url) ? ' target="_blank" rel="noopener"' : '';
  const style = b.style === 'outline' ? 'pf-btn pf-btn-outline' : 'pf-btn';
  return `<a class="${style}" href="${esc(url)}"${ext}>${icon(b.icon)}<span>${esc(b.label)}</span></a>`;
}

// Social link → usable href (email address → mailto:, phone number → WhatsApp/tel)
export function socialHref(item) {
  const raw = String(item.url ?? '').trim();
  if (!raw) return '';
  const name = String(item.name || '').toLowerCase();
  const icon = String(item.icon || '').toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return 'mailto:' + raw;
  const digits = raw.replace(/[^\d]/g, '');
  if (/^[+\d\s()-]{6,}$/.test(raw)) {
    if (name.includes('whatsapp') || icon.includes('whatsapp')) return 'https://wa.me/' + digits;
    return 'tel:+' + digits;
  }
  return safeUrl(raw);
}

// Load a CSS file that sits next to a section/part module (once)
export function loadCss(href) {
  if (document.querySelector(`link[data-pf-css="${href}"]`)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href; l.dataset.pfCss = href;
  document.head.appendChild(l);
}
