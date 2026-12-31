/* ==========================================================================
   Site-wide search modal & live indexer
   Indexes static HTML across all guide pages + dynamic JS datasets in app.js.
   ========================================================================== */

import { NAV_ITEMS } from './layout.js';

const JUMP_STORAGE_KEY = 'homelab-search-jump';
const MAX_RESULTS = 40;

const SUGGESTED_QUERIES = [
  'Proxmox',
  'Tailscale',
  'Hermes',
  'Dokploy',
  'TrueNAS',
  'RTX 3060',
  'T3 Code',
  'Cloudflare',
  'Obsidian',
  'vzdump',
  'Paso secreto',
  'Ollama'
];

const PAGE_DESCRIPTIONS = {
  'index.html': 'Resumen general y capacidades del homelab',
  'hardware.html': 'Maqueta 3D, specs de pve, TrueNAS y discos',
  'plataforma.html': 'Proxmox VE, VM vs LXC vs Docker y Dokploy',
  'red.html': 'Topología, inventario de 20 servicios, Cloudflare y Tailscale',
  'hermes.html': 'Guía Hermes Agent 24/7, skills, perfiles y Obsidian',
  'entorno-g14.html': 'PC Linux / VM dev, T3 Code móvil y flujo con agentes',
  'armalo.html': 'Guía DIY de 7 fases + paso secreto con Claude Code'
};

const SKIP_SELECTOR = [
  'script',
  'style',
  'noscript',
  'svg',
  'canvas',
  '.stage-fallback',
  '.rack-controls',
  '.stage-controls',
  '.copy-btn',
  '.copy-prompt-btn',
  '.diy-secret-copy',
  '.sr-only',
  '#inv-tbody',
  '#hermes-step-nav',
  '#diy-nav',
  '#ins-specs',
  '#ins-list',
  '#ins-summary',
  '#ins-why',
  '#fault-readout',
  '#stack-layers',
  '#stack-copy',
  '#stack-example',
  '#wf-trace',
  '#wf-banner-text',
  '#wf-detail-desc',
  '#topo-detail-desc',
  '#flow-caption',
  '#prof-tree',
  '#prof-config',
  '#prof-user-msg',
  '#prof-bot-msg',
  '#hdemo-prompt',
  '#hdemo-reply',
  '#hdemo-footnote',
  '#step-desc',
  '#step-code',
  '#step-note',
  '#diy-summary',
  '#diy-actions',
  '#diy-code',
  '#diy-verify'
].join(',');

const BLOCK_SELECTORS = [
  'article',
  '.cap-card',
  '.closing-band',
  '.hermes-comp-wrap',
  '.provider-card',
  '.brain-card',
  '.duo-panel'
].join(',');

function currentFile() {
  const path = location.pathname.split('/').pop();
  return path && path.endsWith('.html') ? path : 'index.html';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHtml(html) {
  if (!html) return '';
  if (!/[<&]/.test(html)) return html;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  return extractReadableText(tpl.content);
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function normalizeWithMap(str) {
  const text = String(str || '');
  let norm = '';
  const map = [];
  for (let i = 0; i < text.length; i++) {
    const piece = text[i]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (let j = 0; j < piece.length; j++) {
      norm += piece[j];
      map.push(i);
    }
  }
  map.push(text.length);
  return { norm, map };
}

function cleanSpaces(str) {
  return String(str || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractReadableText(root) {
  const parts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const val = cleanSpaces(node.nodeValue);
    if (val) parts.push(val);
  }
  return cleanSpaces(parts.join(' '));
}

function makeRecord(raw) {
  const title = cleanSpaces(raw.title);
  const body = cleanSpaces(raw.body);
  const meta = cleanSpaces(raw.meta || '');
  const keywords = cleanSpaces(raw.keywords || '');
  const page = raw.page;
  const pageLabel = raw.pageLabel;
  return {
    id: raw.id,
    page,
    pageLabel,
    kind: raw.kind || 'Sección',
    title,
    body,
    meta,
    href: raw.href,
    matchHint: raw.matchHint || '',
    _normTitle: normalizeText(title),
    _normMeta: normalizeText(`${pageLabel} ${raw.kind || ''} ${meta} ${keywords}`),
    _normBody: normalizeText(body)
  };
}

function buildDynamicRecords(data) {
  if (!data) return [];
  const out = [];
  let seq = 0;
  const nextId = (prefix) => `${prefix}-${++seq}`;

  if (data.HARDWARE) {
    Object.entries(data.HARDWARE).forEach(([key, item]) => {
      const specsText = (item.specs || []).map((s) => `${s.label}: ${s.value}`).join(' · ');
      const detailsText = (item.details || []).join(' ');
      out.push(
        makeRecord({
          id: nextId('hw'),
          page: 'hardware.html',
          pageLabel: 'Hardware',
          kind: item.slot || 'Hardware',
          title: item.title,
          meta: item.status || '',
          body: `${item.summary || ''} ${specsText} ${detailsText} ${stripHtml(item.why || '')}`,
          keywords: `${key} hardware pve`,
          href: `./hardware.html?unit=${encodeURIComponent(key)}#maqueta`
        })
      );
    });
  }

  if (data.SCENARIOS) {
    const labels = {
      normal: 'Operación normal',
      dev: 'Programando (PC Linux / VM)',
      ai: 'Inferencia IA (RTX 3060)',
      reboot: 'Reinicio o corte de luz'
    };
    Object.entries(data.SCENARIOS).forEach(([key, sc]) => {
      out.push(
        makeRecord({
          id: nextId('scen'),
          page: 'hardware.html',
          pageLabel: 'Hardware',
          kind: 'Escenario',
          title: labels[key] || key,
          meta: sc.readout || '',
          body: sc.text || '',
          keywords: `escenario ${key} carga ram vram`,
          href: `./hardware.html?scenario=${encodeURIComponent(key)}#maqueta`
        })
      );
    });
  }

  if (data.STACKS) {
    Object.entries(data.STACKS).forEach(([key, s]) => {
      const layersText = (s.layers || []).map((l) => `${l.name} (${l.meta})`).join(' · ');
      out.push(
        makeRecord({
          id: nextId('stack'),
          page: 'plataforma.html',
          pageLabel: 'Proxmox y Dokploy',
          kind: 'Virtualización',
          title: s.title,
          meta: `${s.overhead || ''} · arranque ${s.boot || ''}`,
          body: `${s.copy || ''} ${layersText} ${stripHtml(s.example || '')}`,
          keywords: `${key} vm lxc docker virtualizacion`,
          href: `./plataforma.html?stack=${encodeURIComponent(key)}#proxmox`
        })
      );
    });
  }

  if (data.TOPO_NODES) {
    Object.entries(data.TOPO_NODES).forEach(([key, n]) => {
      out.push(
        makeRecord({
          id: nextId('topo'),
          page: 'red.html',
          pageLabel: 'Red y servicios',
          kind: 'Topología',
          title: n.title,
          meta: n.ip || '',
          body: n.desc || '',
          keywords: `${key} ${n.ip || ''} red topologia`,
          href: `./red.html?node=${encodeURIComponent(key)}#red`
        })
      );
    });
  }

  if (data.FLOWS) {
    const flowTitles = {
      all: 'Topología completa del homelab',
      public: 'Flujo de tráfico público (Cloudflare → NPM → Dokploy)',
      dev: 'Flujo de desarrollo remoto (Tailscale → Hermes y Dokploy)',
      dns: 'Flujo DNS local (AdGuard Home → NPM)',
      nfs: 'Flujo de almacenamiento compartido NFS (TrueNAS)'
    };
    Object.entries(data.FLOWS).forEach(([key, f]) => {
      out.push(
        makeRecord({
          id: nextId('flow'),
          page: 'red.html',
          pageLabel: 'Red y servicios',
          kind: 'Flujo de red',
          title: flowTitles[key] || key,
          body: f.caption || '',
          keywords: `flujo trafico red ${key}`,
          href: `./red.html?flow=${encodeURIComponent(key)}#red`
        })
      );
    });
  }

  if (data.SERVICES) {
    data.SERVICES.forEach((s) => {
      const linksText = (s.links || []).map((l) => l.label).join(' ');
      out.push(
        makeRecord({
          id: nextId('svc'),
          page: 'red.html',
          pageLabel: 'Red y servicios',
          kind: `Inventario · ${s.kind} ${s.id}`,
          title: `${s.name} (${s.kind} ${s.id})`,
          meta: `${s.ip} · ${s.spec}`,
          body: `${s.role} ${s.spec} IP ${s.ip}. ${linksText}`,
          keywords: `${s.name} ${s.kind} ${s.id} ${s.ip} ${s.state} ${linksText}`,
          href: `./red.html?svc=${encodeURIComponent(s.name)}#inventario`
        })
      );
    });
  }

  if (data.HERMES_STEPS) {
    data.HERMES_STEPS.forEach((st, idx) => {
      out.push(
        makeRecord({
          id: nextId('hstep'),
          page: 'hermes.html',
          pageLabel: 'Hermes IA',
          kind: `Instalación · Paso ${st.num}`,
          title: st.title,
          meta: st.meta || st.shortSub || '',
          body: `${st.desc || ''} ${st.note || ''} ${st.code || ''}`,
          keywords: `${st.shortTitle} ${st.shortSub} hermes paso ${st.num}`,
          href: `./hermes.html?step=${idx}#hermes`
        })
      );
    });
  }

  if (data.HERMES_DEMOS) {
    const demoTitles = {
      visuals: 'Hermes genera gráficos y diagramas',
      skills: 'Hermes crea sus propios skills (Radarr → Jellyfin)',
      telegram: 'Subagentes paralelos desde Telegram y perfiles',
      homelab: 'Hermes opera el homelab y chequea discos'
    };
    Object.entries(data.HERMES_DEMOS).forEach(([key, d]) => {
      out.push(
        makeRecord({
          id: nextId('hdemo'),
          page: 'hermes.html',
          pageLabel: 'Hermes IA',
          kind: 'Demo Hermes',
          title: demoTitles[key] || key,
          meta: d.channel || '',
          body: `${d.prompt || ''} ${stripHtml(d.reply || '')} ${d.footnote || ''}`,
          keywords: `hermes demo ${key}`,
          href: `./hermes.html?demo=${encodeURIComponent(key)}#como-lo-usamos`
        })
      );
    });
  }

  if (data.PROFILES) {
    Object.entries(data.PROFILES).forEach(([key, p]) => {
      out.push(
        makeRecord({
          id: nextId('prof'),
          page: 'hermes.html',
          pageLabel: 'Hermes IA',
          kind: `Perfil @${key}`,
          title: `Perfil de Hermes: @${key}`,
          meta: `~/.hermes/profiles/${key}/`,
          body: `${p.userMsg || ''} ${stripHtml(p.botMsg || '')} ${p.tree || ''} ${p.config || ''}`,
          keywords: `perfil hermes ${key} soul.md config.yaml cron`,
          href: `./hermes.html?perfil=${encodeURIComponent(key)}#hermes`
        })
      );
    });
  }

  if (data.WORKFLOW_SCENARIOS) {
    Object.entries(data.WORKFLOW_SCENARIOS).forEach(([key, sc]) => {
      if (key === 'all') return;
      const stepsText = (sc.steps || []).map((s) => s.label).join(' → ');
      out.push(
        makeRecord({
          id: nextId('wf'),
          page: 'entorno-g14.html',
          pageLabel: 'Entorno dev',
          kind: 'Flujo agentes',
          title: sc.badge || key,
          meta: stepsText,
          body: `${sc.text || ''} ${stepsText}`,
          keywords: `flujo agentes ${key} grok hermes t3`,
          href: `./entorno-g14.html?ejemplo=${encodeURIComponent(key)}#entorno-g14`
        })
      );
    });
  }

  if (data.WORKFLOW_NODES) {
    Object.entries(data.WORKFLOW_NODES).forEach(([key, n]) => {
      out.push(
        makeRecord({
          id: nextId('wfnode'),
          page: 'entorno-g14.html',
          pageLabel: 'Entorno dev',
          kind: 'Nodo del flujo',
          title: n.title,
          meta: n.tag || '',
          body: n.desc || '',
          keywords: `${key} ${n.tag || ''}`,
          href: `./entorno-g14.html?wfnode=${encodeURIComponent(key)}#entorno-g14`
        })
      );
    });
  }

  if (data.DIY_PHASES) {
    data.DIY_PHASES.forEach((ph, idx) => {
      const actionsText = (ph.actions || []).map((a) => stripHtml(a)).join(' ');
      const kind = ph.isSecret ? '★ Paso súper secreto' : `Guía DIY · Fase ${ph.num}`;
      out.push(
        makeRecord({
          id: nextId('diy'),
          page: 'armalo.html',
          pageLabel: 'Armalo',
          kind,
          title: ph.title,
          meta: ph.meta || ph.shortSub || '',
          body: `${ph.summary || ''} ${actionsText} ${stripHtml(ph.verify || '')} ${ph.code || ''}`,
          keywords: `${ph.shortTitle} ${ph.shortSub} armalo fase ${ph.num} ${ph.isSecret ? 'secreto claude code ssh prompt' : ''}`,
          href: `./armalo.html?fase=${idx}#armalo`
        })
      );
    });
  }

  return out;
}

function findAnchorId(el) {
  if (el.id) return el.id;
  const headingWithId = el.querySelector('h1[id], h2[id], h3[id], h4[id]');
  if (headingWithId && headingWithId.id) return headingWithId.id;
  const section = el.closest('section[id], [id]');
  return section && section.id ? section.id : '';
}

function extractPageRecords(doc, pageFile, pageLabel) {
  const main = doc.querySelector('main');
  if (!main) return [];
  const clone = main.cloneNode(true);
  clone.querySelectorAll(SKIP_SELECTOR).forEach((el) => el.remove());

  const records = [];
  let seq = 0;
  const seenKey = new Set();

  const pushUnique = (rec) => {
    if (!rec.title || rec.body.length < 12) return;
    const dedup = `${rec.page}|${rec.href}|${normalizeText(rec.title)}`;
    if (seenKey.has(dedup)) return;
    seenKey.add(dedup);
    records.push(rec);
  };

  // 1. Hero section
  const hero = clone.querySelector('section.page-hero, section.hero-section');
  if (hero) {
    const h1 = hero.querySelector('h1');
    const title = h1 ? cleanSpaces(h1.textContent) : pageLabel;
    const bodyClone = hero.cloneNode(true);
    bodyClone.querySelectorAll('h1, .page-chips, .hero-actions').forEach((n) => n.remove());
    const body = extractReadableText(bodyClone);
    pushUnique(
      makeRecord({
        id: `html-${pageFile}-hero`,
        page: pageFile,
        pageLabel,
        kind: 'Página',
        title,
        body,
        href: `./${pageFile}`,
        matchHint: title
      })
    );
  }

  // 2. Semantic cards, articles and panels (non-nested)
  const candidates = Array.from(clone.querySelectorAll(BLOCK_SELECTORS)).filter((el) => {
    const parentBlock = el.parentElement && el.parentElement.closest(BLOCK_SELECTORS);
    return !parentBlock;
  });

  candidates.forEach((block) => {
    const heading = block.querySelector('h2, h3, h4');
    const section = block.closest('section');
    const sectionH2 = section && section.querySelector('.section-title, h2');
    const sectionTitle = sectionH2 ? cleanSpaces(sectionH2.textContent) : '';
    const title = heading ? cleanSpaces(heading.textContent) : sectionTitle || pageLabel;
    const bodyClone = block.cloneNode(true);
    if (heading) {
      const hClone = bodyClone.querySelector('h2, h3, h4');
      if (hClone) hClone.remove();
    }
    const body = extractReadableText(bodyClone);
    const anchor = findAnchorId(block);
    const href = anchor ? `./${pageFile}#${anchor}` : `./${pageFile}`;
    const kind =
      sectionTitle && normalizeText(sectionTitle) !== normalizeText(title)
        ? sectionTitle
        : 'Sección';

    pushUnique(
      makeRecord({
        id: `html-${pageFile}-b-${++seq}`,
        page: pageFile,
        pageLabel,
        kind: kind.length > 34 ? `${kind.slice(0, 32)}…` : kind,
        title,
        meta: sectionTitle,
        body,
        href,
        matchHint: title
      })
    );
  });

  // 3. Section headers & remaining content outside captured blocks
  clone.querySelectorAll('section').forEach((section) => {
    if (section.matches('.page-hero, .hero-section, .closing-band')) return;
    const secClone = section.cloneNode(true);
    secClone.querySelectorAll(BLOCK_SELECTORS).forEach((el) => el.remove());
    const h2 = secClone.querySelector('.section-title, h2');
    if (!h2) return;
    const title = cleanSpaces(h2.textContent);
    h2.remove();
    const body = extractReadableText(secClone);
    if (body.length < 20) return;
    const anchor = section.id || (section.querySelector('[id]') && section.querySelector('[id]').id) || '';
    const href = anchor ? `./${pageFile}#${anchor}` : `./${pageFile}`;
    pushUnique(
      makeRecord({
        id: `html-${pageFile}-s-${++seq}`,
        page: pageFile,
        pageLabel,
        kind: 'Sección',
        title,
        body,
        href,
        matchHint: title
      })
    );
  });

  return records;
}

function scoreRecord(rec, normQuery, tokens, requireAll) {
  const combined = `${rec._normTitle} ${rec._normMeta} ${rec._normBody}`;
  let matchedTokens = 0;
  let score = 0;

  for (const tok of tokens) {
    const inTitle = rec._normTitle.indexOf(tok);
    const inMeta = rec._normMeta.indexOf(tok);
    const inBody = rec._normBody.indexOf(tok);

    if (inTitle === -1 && inMeta === -1 && inBody === -1) {
      if (requireAll) return 0;
      continue;
    }

    matchedTokens++;

    if (inTitle !== -1) {
      const boundary = inTitle === 0 || !/[a-z0-9]/.test(rec._normTitle[inTitle - 1]);
      score += boundary ? 42 : 26;
    }
    if (inMeta !== -1) {
      const boundary = inMeta === 0 || !/[a-z0-9]/.test(rec._normMeta[inMeta - 1]);
      score += boundary ? 22 : 12;
    }
    if (inBody !== -1) {
      const boundary = inBody === 0 || !/[a-z0-9]/.test(rec._normBody[inBody - 1]);
      score += boundary ? 14 : 7;
      // Small bonus for additional occurrences (capped at 4)
      let hits = 1;
      let pos = inBody + tok.length;
      while (hits < 4 && (pos = rec._normBody.indexOf(tok, pos)) !== -1) {
        hits++;
        pos += tok.length;
      }
      score += (hits - 1) * 2;
    }
  }

  if (matchedTokens === 0) return 0;

  if (tokens.length > 1) {
    if (rec._normTitle.includes(normQuery)) score += 110;
    else if (combined.includes(normQuery)) score += 50;
  } else if (rec._normTitle === normQuery) {
    score += 90;
  }

  // Slight boost if all tokens matched in fallback mode
  if (!requireAll) {
    score = score * (matchedTokens / tokens.length);
  }

  return score;
}

function highlightText(text, tokens) {
  if (!text || !tokens.length) return escapeHtml(text || '');
  const { norm, map } = normalizeWithMap(text);
  const ranges = [];

  for (const tok of tokens) {
    if (!tok) continue;
    let pos = 0;
    while ((pos = norm.indexOf(tok, pos)) !== -1) {
      const start = map[pos];
      const end = map[pos + tok.length];
      if (end > start) ranges.push([start, end]);
      pos += tok.length;
    }
  }

  if (!ranges.length) return escapeHtml(text);

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  let html = '';
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) html += escapeHtml(text.slice(cursor, start));
    html += `<mark>${escapeHtml(text.slice(start, end))}</mark>`;
    cursor = end;
  }
  if (cursor < text.length) html += escapeHtml(text.slice(cursor));
  return html;
}

function buildSnippet(body, tokens, maxLen = 170) {
  if (!body) return '';
  if (body.length <= maxLen) return highlightText(body, tokens);

  const { norm, map } = normalizeWithMap(body);
  let firstPos = -1;
  for (const tok of tokens) {
    const idx = norm.indexOf(tok);
    if (idx !== -1 && (firstPos === -1 || idx < firstPos)) {
      firstPos = idx;
    }
  }

  const origCenter = firstPos !== -1 ? map[firstPos] : 0;
  let start = Math.max(0, origCenter - 48);
  let end = Math.min(body.length, start + maxLen);

  if (end - start < maxLen) {
    start = Math.max(0, end - maxLen);
  }

  // Snap to word boundaries where convenient
  if (start > 0) {
    const nextSpace = body.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < origCenter && nextSpace - start < 18) {
      start = nextSpace + 1;
    }
  }
  if (end < body.length) {
    const prevSpace = body.lastIndexOf(' ', end);
    if (prevSpace > start + 80) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < body.length ? '…' : '';
  return `${prefix}${highlightText(body.slice(start, end), tokens)}${suffix}`;
}

function scrollAndPulseTarget(hash, matchHint) {
  let target = null;
  if (hash) {
    const id = decodeURIComponent(hash.replace(/^#/, ''));
    target = id && document.getElementById(id);
  }

  // If we have a specific heading/card hint inside a larger section, try to pinpoint it
  if (matchHint) {
    const normHint = normalizeText(matchHint);
    const scope = target || document.querySelector('main') || document.body;
    const headings = scope.querySelectorAll('h1, h2, h3, h4');
    for (const h of headings) {
      if (normalizeText(h.textContent) === normHint) {
        target = h.closest('article, .cap-card, .access-panel, .spec-panel, .g14-card, .starter-card, .hermes-use-card, .brain-card, .duo-panel, section') || h;
        break;
      }
    }
  }

  if (!target) return;

  // Ensure any .reveal wrapper becomes immediately visible
  target.classList.add('is-visible');
  const revealParent = target.closest('.reveal');
  if (revealParent) revealParent.classList.add('is-visible');
  target.querySelectorAll('.reveal').forEach((n) => n.classList.add('is-visible'));

  const top = target.getBoundingClientRect().top + window.scrollY - 76;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });

  target.classList.remove('search-target-pulse');
  // Force reflow to restart animation if pulsed twice
  void target.offsetWidth;
  target.classList.add('search-target-pulse');
  setTimeout(() => {
    target.classList.remove('search-target-pulse');
  }, 2000);
}

function consumePendingJump() {
  try {
    const raw = sessionStorage.getItem(JUMP_STORAGE_KEY);
    if (!raw) return;
    sessionStorage.removeItem(JUMP_STORAGE_KEY);
    const data = JSON.parse(raw);
    if (!data || Date.now() - data.ts > 10000) return;
    if (data.page && data.page !== currentFile()) return;
    requestAnimationFrame(() => {
      setTimeout(() => scrollAndPulseTarget(data.hash || location.hash, data.matchHint), 60);
    });
  } catch (_) {}
}

function createModalDom() {
  const wrap = document.createElement('div');
  wrap.id = 'search-modal';
  wrap.className = 'search-modal';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="search-backdrop" data-search-close></div>
    <div class="search-dialog" role="dialog" aria-modal="true" aria-labelledby="search-dialog-title">
      <h2 id="search-dialog-title" class="sr-only">Buscar en la guía del homelab</h2>
      <div class="search-head">
        <span class="search-head-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </span>
        <input
          id="search-input"
          class="search-input"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="search-results"
          aria-label="Buscar palabras en toda la guía"
          placeholder="Buscar en la guía… (ej. Tailscale, RTX 3060, vzdump, Obsidian)"
          autocomplete="off"
          spellcheck="false"
        >
        <button type="button" id="search-clear" class="search-clear" aria-label="Limpiar búsqueda" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
        <button type="button" class="search-esc" data-search-close aria-label="Cerrar buscador">Esc</button>
      </div>
      <div id="search-filters" class="search-filters" hidden></div>
      <div id="search-status" class="search-status" aria-live="polite" hidden></div>
      <div id="search-body" class="search-body">
        <div id="search-home" class="search-home"></div>
        <div id="search-results" class="search-results" role="listbox" aria-label="Resultados de búsqueda" hidden></div>
        <div id="search-empty" class="search-empty" hidden></div>
      </div>
      <div class="search-footer">
        <div class="search-hints" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
          <span><kbd>↵</kbd> abrir</span>
          <span><kbd>Esc</kbd> cerrar</span>
        </div>
        <span id="search-index-meta" class="search-index-meta mono">7 páginas · guía completa</span>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  return wrap;
}

export function initSearch(dynamicData) {
  consumePendingJump();

  const trigger = document.getElementById('search-trigger');
  const modal = createModalDom();
  const dialog = modal.querySelector('.search-dialog');
  const input = modal.querySelector('#search-input');
  const clearBtn = modal.querySelector('#search-clear');
  const filtersEl = modal.querySelector('#search-filters');
  const statusEl = modal.querySelector('#search-status');
  const homeEl = modal.querySelector('#search-home');
  const resultsEl = modal.querySelector('#search-results');
  const emptyEl = modal.querySelector('#search-empty');
  const indexMetaEl = modal.querySelector('#search-index-meta');

  let indexPromise = null;
  let records = [];
  let loadedPages = 0;
  let failedPages = 0;
  let isOpen = false;
  let activePageFilter = 'all';
  let currentMatches = [];
  let activeIdx = -1;
  let lastFocused = null;

  function renderHome() {
    const chips = SUGGESTED_QUERIES.map(
      (term) => `<button type="button" class="search-chip" data-search-suggest="${escapeHtml(term)}">${escapeHtml(term)}</button>`
    ).join('');

    const pages = NAV_ITEMS.map((item) => {
      const file = item.href.replace('./', '');
      const isCurrent = file === currentFile();
      return `<a class="search-page-card" href="${item.href}" data-search-page-link>
        <div class="search-page-card-head">
          <strong>${escapeHtml(item.label)}</strong>
          ${isCurrent ? '<span class="search-current-badge">Acá</span>' : '<span aria-hidden="true">→</span>'}
        </div>
        <span>${escapeHtml(PAGE_DESCRIPTIONS[file] || '')}</span>
      </a>`;
    }).join('');

    homeEl.innerHTML = `
      <div class="search-home-block">
        <div class="search-home-label">Búsquedas frecuentes</div>
        <div class="search-chips">${chips}</div>
      </div>
      <div class="search-home-block">
        <div class="search-home-label">Ir directo a una sección</div>
        <div class="search-pages-grid">${pages}</div>
      </div>
    `;
  }

  async function ensureIndex() {
    if (indexPromise) return indexPromise;
    indexMetaEl.textContent = 'Indexando guía…';

    indexPromise = (async () => {
      const curFile = currentFile();
      const dynamicRecords = buildDynamicRecords(dynamicData);
      const htmlRecords = [];
      const parser = new DOMParser();

      const tasks = NAV_ITEMS.map(async (item) => {
        const file = item.href.replace('./', '');
        if (file === curFile) {
          loadedPages++;
          return extractPageRecords(document, file, item.label);
        }
        try {
          const res = await fetch(item.href, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const html = await res.text();
          const doc = parser.parseFromString(html, 'text/html');
          loadedPages++;
          return extractPageRecords(doc, file, item.label);
        } catch (_) {
          failedPages++;
          return [];
        }
      });

      const pageChunks = await Promise.all(tasks);
      pageChunks.forEach((chunk) => htmlRecords.push(...chunk));

      records = [...dynamicRecords, ...htmlRecords];

      if (failedPages > 0) {
        indexMetaEl.textContent = `${loadedPages} pág. + datos interactivos (${records.length} bloques)`;
      } else {
        indexMetaEl.textContent = `${loadedPages} páginas · ${records.length} bloques indexados`;
      }

      if (isOpen && input.value.trim()) {
        runSearch(input.value);
      }
      return records;
    })();

    return indexPromise;
  }

  function setActiveIndex(idx) {
    const items = resultsEl.querySelectorAll('.search-result');
    if (!items.length) {
      activeIdx = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    const clamped = ((idx % items.length) + items.length) % items.length;
    activeIdx = clamped;
    items.forEach((el, i) => {
      const active = i === clamped;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) {
        input.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function renderResults(query, allMatches, isFallback) {
    const tokens = normalizeText(query).split(/\s+/).filter(Boolean);

    if (!allMatches.length) {
      currentMatches = [];
      filtersEl.hidden = true;
      filtersEl.innerHTML = '';
      statusEl.hidden = true;
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
      homeEl.hidden = true;
      emptyEl.hidden = false;
      const quickChips = SUGGESTED_QUERIES.slice(0, 6)
        .map((t) => `<button type="button" class="search-chip" data-search-suggest="${escapeHtml(t)}">${escapeHtml(t)}</button>`)
        .join('');
      emptyEl.innerHTML = `
        <p class="search-empty-title">No encontramos coincidencias para <strong>“${escapeHtml(query.trim())}”</strong></p>
        <p class="search-empty-sub">Probá con una palabra más corta, un servicio o una IP (ej. <code>120</code>, <code>ZFS</code>, <code>Tailscale</code>).</p>
        <div class="search-chips search-chips-center">${quickChips}</div>
      `;
      activeIdx = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }

    // Count matches per page for filter pills
    const pageCounts = new Map();
    for (const m of allMatches) {
      const prev = pageCounts.get(m.rec.page) || { label: m.rec.pageLabel, count: 0 };
      prev.count++;
      pageCounts.set(m.rec.page, prev);
    }

    if (activePageFilter !== 'all' && !pageCounts.has(activePageFilter)) {
      activePageFilter = 'all';
    }

    if (pageCounts.size > 1) {
      const pills = [
        `<button type="button" class="search-filter-pill${activePageFilter === 'all' ? ' is-active' : ''}" data-search-filter="all">Todas <span>${allMatches.length}</span></button>`
      ];
      NAV_ITEMS.forEach((item) => {
        const file = item.href.replace('./', '');
        const info = pageCounts.get(file);
        if (!info) return;
        pills.push(
          `<button type="button" class="search-filter-pill${activePageFilter === file ? ' is-active' : ''}" data-search-filter="${escapeHtml(file)}">${escapeHtml(info.label)} <span>${info.count}</span></button>`
        );
      });
      filtersEl.innerHTML = pills.join('');
      filtersEl.hidden = false;
    } else {
      filtersEl.innerHTML = '';
      filtersEl.hidden = true;
    }

    const visible = (
      activePageFilter === 'all'
        ? allMatches
        : allMatches.filter((m) => m.rec.page === activePageFilter)
    ).slice(0, MAX_RESULTS);

    currentMatches = visible;

    const totalVisible =
      activePageFilter === 'all'
        ? allMatches.length
        : pageCounts.get(activePageFilter)?.count || visible.length;
    const pagesWord = pageCounts.size === 1 ? '1 página' : `${pageCounts.size} páginas`;
    const plural = totalVisible === 1 ? 'resultado' : 'resultados';
    const fallbackNote = isFallback ? ' · coincidencia parcial' : '';
    statusEl.textContent = `${totalVisible} ${plural} en ${pagesWord}${fallbackNote}`;
    statusEl.hidden = false;

    homeEl.hidden = true;
    emptyEl.hidden = true;
    resultsEl.hidden = false;

    resultsEl.innerHTML = visible
      .map((m, idx) => {
        const rec = m.rec;
        const titleHtml = highlightText(rec.title, tokens);
        const kindHtml = highlightText(rec.kind, tokens);
        const snippetHtml = buildSnippet(rec.body, tokens, 168);
        const metaHtml = rec.meta ? `<span class="search-result-extra mono">${highlightText(rec.meta, tokens)}</span>` : '';
        return `<a
          id="search-opt-${idx}"
          class="search-result${idx === 0 ? ' is-active' : ''}"
          role="option"
          aria-selected="${idx === 0 ? 'true' : 'false'}"
          href="${escapeHtml(rec.href)}"
          data-result-idx="${idx}"
        >
          <div class="search-result-meta">
            <span class="search-result-page">${escapeHtml(rec.pageLabel)}</span>
            <span class="search-result-sep" aria-hidden="true">·</span>
            <span class="search-result-kind">${kindHtml}</span>
            ${metaHtml}
          </div>
          <div class="search-result-title">${titleHtml}</div>
          ${snippetHtml ? `<p class="search-result-snippet">${snippetHtml}</p>` : ''}
        </a>`;
      })
      .join('');

    setActiveIndex(0);
  }

  function runSearch(rawQuery) {
    const query = rawQuery || '';
    const trimmed = query.trim();
    clearBtn.hidden = !trimmed;

    if (!trimmed) {
      activePageFilter = 'all';
      currentMatches = [];
      activeIdx = -1;
      filtersEl.hidden = true;
      statusEl.hidden = true;
      resultsEl.hidden = true;
      emptyEl.hidden = true;
      homeEl.hidden = false;
      input.removeAttribute('aria-activedescendant');
      return;
    }

    const normQuery = normalizeText(trimmed);
    const tokens = normQuery.split(/\s+/).filter(Boolean);
    if (!tokens.length) return;

    // First pass: AND across all tokens
    let scored = [];
    let isFallback = false;

    for (const rec of records) {
      const score = scoreRecord(rec, normQuery, tokens, true);
      if (score > 0) scored.push({ rec, score });
    }

    // Fallback pass for multi-word queries if AND returned nothing
    if (!scored.length && tokens.length > 1) {
      isFallback = true;
      for (const rec of records) {
        const score = scoreRecord(rec, normQuery, tokens, false);
        if (score > 0) scored.push({ rec, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    renderResults(trimmed, scored, isFallback);
  }

  function navigateToResult(rec, event) {
    const url = new URL(rec.href, location.href);
    const targetFile = url.pathname.split('/').pop() || 'index.html';
    const isSamePage = targetFile === currentFile();

    try {
      sessionStorage.setItem(
        JUMP_STORAGE_KEY,
        JSON.stringify({
          page: targetFile,
          hash: url.hash,
          matchHint: rec.matchHint || '',
          query: input.value.trim(),
          ts: Date.now()
        })
      );
    } catch (_) {}

    if (isSamePage) {
      if (event) event.preventDefault();
      closeModal({ restoreFocus: false });
      try {
        history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch (_) {}
      window.dispatchEvent(
        new CustomEvent('homelab:search-jump', {
          detail: { params: url.searchParams, hash: url.hash }
        })
      );
      requestAnimationFrame(() => {
        scrollAndPulseTarget(url.hash, rec.matchHint || '');
      });
    } else {
      closeModal({ restoreFocus: false });
      if (!event) {
        location.href = rec.href;
      }
    }
  }

  function openModal() {
    if (isOpen) return;
    isOpen = true;
    lastFocused = document.activeElement;

    // Close mobile menu if open
    const mobileMenu = document.getElementById('mobile-menu');
    const navToggle = document.querySelector('.nav-toggle');
    if (mobileMenu && !mobileMenu.hidden) {
      mobileMenu.hidden = true;
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    }

    modal.hidden = false;
    document.body.classList.add('search-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    ensureIndex();
    if (!input.value.trim()) {
      runSearch('');
    } else {
      runSearch(input.value);
    }

    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  }

  function closeModal({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    input.blur();
    modal.hidden = true;
    document.body.classList.remove('search-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && lastFocused && lastFocused !== document.body && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  // Render initial home view
  renderHome();

  // Trigger button wiring (+ lazy prefetch on hover/focus)
  if (trigger) {
    trigger.addEventListener('click', openModal);
    trigger.addEventListener('pointerenter', () => ensureIndex(), { once: true });
    trigger.addEventListener('focus', () => ensureIndex(), { once: true });
  }

  // Modal controls
  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-search-close]')) {
      closeModal();
      return;
    }

    const suggestBtn = event.target.closest('[data-search-suggest]');
    if (suggestBtn) {
      activePageFilter = 'all';
      input.value = suggestBtn.dataset.searchSuggest;
      ensureIndex().then(() => runSearch(input.value));
      runSearch(input.value);
      input.focus();
      return;
    }

    const filterBtn = event.target.closest('[data-search-filter]');
    if (filterBtn) {
      activePageFilter = filterBtn.dataset.searchFilter;
      runSearch(input.value);
      input.focus();
      return;
    }

    const resultLink = event.target.closest('.search-result');
    if (resultLink) {
      const idx = Number(resultLink.dataset.resultIdx);
      const match = currentMatches[idx];
      if (match) {
        navigateToResult(match.rec, event);
      }
      return;
    }

    const pageLink = event.target.closest('[data-search-page-link]');
    if (pageLink) {
      closeModal({ restoreFocus: false });
    }
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    activePageFilter = 'all';
    runSearch('');
    input.focus();
  });

  input.addEventListener('input', () => {
    activePageFilter = 'all';
    runSearch(input.value);
  });

  // Keyboard navigation inside modal
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
      return;
    }

    if (event.key === 'ArrowDown') {
      if (currentMatches.length) {
        event.preventDefault();
        setActiveIndex(activeIdx + 1);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (currentMatches.length) {
        event.preventDefault();
        setActiveIndex(activeIdx - 1);
      }
      return;
    }

    if (event.key === 'Enter' && document.activeElement === input) {
      if (currentMatches.length && activeIdx >= 0 && currentMatches[activeIdx]) {
        event.preventDefault();
        navigateToResult(currentMatches[activeIdx].rec, null);
      }
      return;
    }

    // Focus trap for Tab
    if (event.key === 'Tab') {
      const focusable = Array.from(
        dialog.querySelectorAll(
          'a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Global keyboard shortcuts: Cmd/Ctrl + K and "/"
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (isOpen) closeModal();
      else openModal();
      return;
    }

    if (
      !isOpen &&
      event.key === '/' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (document.activeElement && document.activeElement.isContentEditable);
      if (!isEditable) {
        event.preventDefault();
        openModal();
      }
    }
  });
}
