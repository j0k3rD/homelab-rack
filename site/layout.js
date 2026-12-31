/* Shared site header, mobile menu, theme toggle and footer. */

export const NAV_ITEMS = [
  { href: './index.html', label: 'Inicio' },
  { href: './hardware.html', label: 'Hardware' },
  { href: './plataforma.html', label: 'Proxmox y Dokploy' },
  { href: './red.html', label: 'Red y servicios' },
  { href: './hermes.html', label: 'Hermes IA', highlight: 'hermes' },
  { href: './entorno-g14.html', label: 'Entorno dev' },
  { href: './armalo.html', label: 'Armalo', highlight: 'armalo' }
];

const THEME_STORAGE_KEY = 'homelab-theme';
const SUN_ICON =
  '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_ICON =
  '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const MENU_ICON =
  '<svg class="icon-menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const CLOSE_ICON =
  '<svg class="icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const SEARCH_ICON =
  '<svg class="icon-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

function currentFile() {
  const path = location.pathname.split('/').pop();
  return path && path.endsWith('.html') ? path : 'index.html';
}

function navLink(item, active) {
  const current = active === item.href.replace('./', '') ? ' aria-current="page"' : '';
  const cta = item.highlight ? ` class="nav-cta nav-cta-${item.highlight}"` : '';
  const dot = item.highlight === 'hermes' ? '<span class="nav-cta-dot" aria-hidden="true"></span>' : '';
  return `<a href="${item.href}"${cta}${current}>${dot}${item.label}</a>`;
}

function isApplePlatform() {
  if (typeof navigator === 'undefined') return false;
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /mac|iphone|ipad|ipod/i.test(plat);
}

function headerHtml() {
  const active = currentFile();
  const desktopLinks = NAV_ITEMS.filter((i) => i.href !== './index.html')
    .map((i) => navLink(i, active))
    .join('');
  const mobileLinks = NAV_ITEMS.map((i) => navLink(i, active)).join('');
  const shortcutLabel = isApplePlatform() ? '⌘K' : 'Ctrl K';

  return `
    <div class="container nav-inner">
      <a href="./index.html" class="nav-brand"${active === 'index.html' ? ' aria-current="page"' : ''}>
        <span class="brand-mark" aria-hidden="true"></span>
        <span>Homelab</span>
      </a>
      <nav class="nav-links" aria-label="Secciones principales">
        ${desktopLinks}
      </nav>
      <div class="nav-actions">
        <button type="button" id="search-trigger" class="search-trigger" aria-label="Buscar en la guía (${shortcutLabel})" title="Buscar en la guía (${shortcutLabel})" aria-haspopup="dialog" aria-expanded="false">
          ${SEARCH_ICON}
          <span class="search-trigger-label">Buscar</span>
          <kbd class="search-kbd" aria-hidden="true">${shortcutLabel}</kbd>
        </button>
        <button type="button" id="theme-toggle" class="theme-toggle" aria-label="Cambiar tema" title="Cambiar tema claro/oscuro">
          ${SUN_ICON}${MOON_ICON}
        </button>
        <button type="button" class="nav-toggle" aria-controls="mobile-menu" aria-expanded="false" aria-label="Abrir menú">
          ${MENU_ICON}${CLOSE_ICON}
        </button>
      </div>
    </div>
    <div id="mobile-menu" class="mobile-menu" hidden>
      <nav aria-label="Menú mobile">
        ${mobileLinks}
      </nav>
    </div>`;
}

function footerHtml() {
  return `
    <div class="container footer-inner">
      <div class="footer-brand">
        <a href="./index.html" class="nav-brand">
          <span class="brand-mark" aria-hidden="true"></span>
          <strong>homelab.aaronmoya.com.ar</strong>
        </a>
        <p>Un nodo Proxmox VE en casa (i5-7400 · 32 GB · RTX 3060) + estación de desarrollo Linux (o VM). Relevamiento de hardware: 31-dic-2026.</p>
      </div>
      <div class="footer-col">
        <h3>Explorar</h3>
        <a href="./index.html">Inicio</a>
        <a href="./hardware.html">Hardware</a>
        <a href="./plataforma.html">Proxmox y Dokploy</a>
      </div>
      <div class="footer-col">
        <h3>Infraestructura</h3>
        <a href="./red.html">Red y servicios</a>
        <a href="./hermes.html">Hermes IA</a>
        <a href="./entorno-g14.html">Entorno dev</a>
      </div>
      <div class="footer-col">
        <h3>Guías</h3>
        <a href="./armalo.html">Armalo en tu PC</a>
        <a href="./red.html#acceso">Cloudflare y Tailscale</a>
        <a href="./hardware.html#rack-red">Rack y red</a>
      </div>
      <div class="footer-bottom">
        <span class="mono">homelab.aaronmoya.com.ar</span>
        <span>Datos estáticos relevados al 31-dic-2026 · sin métricas en vivo</span>
      </div>
    </div>`;
}

function getStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch (_) {
    return null;
  }
}

function applyTheme(theme) {
  const resolved = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#000000' : '#f1f1f0');
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const isDark = resolved === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Activar modo claro' : 'Activar modo oscuro');
    btn.setAttribute('title', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }
}

export function mountLayout() {
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = headerHtml();
    const toggle = header.querySelector('.nav-toggle');
    const menu = header.querySelector('#mobile-menu');
    const setOpen = (open) => {
      if (!toggle || !menu) return;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.hidden = !open;
    };
    if (toggle && menu) {
      toggle.addEventListener('click', () => setOpen(menu.hidden));
      menu.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth >= 960) setOpen(false);
      });
    }
  }

  const footer = document.querySelector('[data-site-footer]');
  if (footer) footer.innerHTML = footerHtml();

  const initial = document.documentElement.dataset.theme || getStoredTheme() || 'dark';
  applyTheme(initial);
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch (_) {}
      applyTheme(next);
    });
  }
}
