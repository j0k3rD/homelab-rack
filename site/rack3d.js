/* ==========================================================================
   Interactive 3D Real Homelab Workbench (Three.js ES Module)
   Models the actual hardware running today:
   - Single Proxmox VE Mid-Tower Server (pve · 192.168.100.100) with open cutaway:
       * ASRock H110M + Intel i5-7400 + 32 GB DDR4
       * NVIDIA GeForce RTX 3060 12 GB (slides out on selection)
       * Kingston SA400 240 GB SSD (ZFS rpool)
       * Kingston SA400 480 GB SSD (ssd480: Dokploy, Hermes, Ollama)
       * 2x 1 TB HDD Mirror Cage (Seagate + Toshiba -> TrueNAS)
   - ASUS ROG Zephyrus G14 (g14 · Omarchy Linux · Ryzen 7 5800HS · Tailscale)
   - LAN Router / Gateway (192.168.100.1) + physical Ethernet & Tailscale links
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

function createCanvasTexture(lines, opts) {
  const canvas = document.createElement('canvas');
  canvas.width = opts.width || 320;
  canvas.height = opts.height || 180;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = opts.bg || '#11161f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  }

  ctx.fillStyle = opts.color || '#d9e3f0';
  ctx.font = opts.font || '600 18px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = opts.align || 'left';

  const x = opts.align === 'center' ? canvas.width / 2 : 16;
  const lineH = canvas.height / (lines.length + 1);
  lines.forEach((line, idx) => {
    ctx.fillStyle = (opts.lineColors && opts.lineColors[idx]) || opts.color || '#d9e3f0';
    ctx.fillText(line, x, lineH * (idx + 1));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return { canvas, ctx, tex };
}

function createRackWorkbench(options) {
  const canvas = options.canvas;
  const fallbackEl = options.fallback;
  const badgeEl = options.badge;
  const onSelect = options.onSelect || function () {};

  if (!canvas) {
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    return null;
  }

  const parent = canvas.parentElement;
  const width = parent.clientWidth || 720;
  const height = parent.clientHeight || 540;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);

  const target = new THREE.Vector3(0.15, 0.25, 0);
  const orbit = {
    theta: 0.36,
    phi: 1.24,
    radius: 9.2,
    targetTheta: 0.36,
    targetPhi: 1.24,
    targetRadius: 9.2
  };

  const PRESETS = {
    iso: { theta: 0.36, phi: 1.24, radius: 9.2 },
    tower: { theta: -0.05, phi: 1.38, radius: 6.2 },
    g14: { theta: 0.85, phi: 1.18, radius: 6.8 },
    rear: { theta: 2.65, phi: 1.22, radius: 9.2 }
  };

  // Studio hardware lighting
  scene.add(new THREE.AmbientLight(0xdce4f0, 0.78));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(5, 9, 7);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9fb8db, 0.55);
  fillLight.position.set(-7, 4, 4);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xcbd5e1, 0.55);
  rimLight.position.set(-1, 5, -7);
  scene.add(rimLight);

  // Subtle architectural desk surface + grid
  const floorGrid = new THREE.GridHelper(18, 36, 0x333c4c, 0x202530);
  floorGrid.position.y = -1.6;
  scene.add(floorGrid);

  const deskMat = new THREE.MeshStandardMaterial({ color: 0x1b1f27, metalness: 0.15, roughness: 0.78 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 3.8), deskMat);
  desk.position.set(0.15, -1.54, 0);
  scene.add(desk);

  const root = new THREE.Group();
  scene.add(root);

  // Shared materials
  const caseOuterMat = new THREE.MeshStandardMaterial({ color: 0x222731, metalness: 0.65, roughness: 0.38 });
  const caseInnerMat = new THREE.MeshStandardMaterial({ color: 0x171b22, metalness: 0.5, roughness: 0.55 });
  const metalLight = new THREE.MeshStandardMaterial({ color: 0x9aa4b4, metalness: 0.75, roughness: 0.28 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1a2824, metalness: 0.25, roughness: 0.6 });

  const units = new Map();
  const pickables = [];
  const ledBuckets = { pve: [], gpu: [], g14: [], router: [], hdd: [] };
  let tailscaleBeamMat = null;
  let g14ScreenState = null;

  function registerUnit(id, label, group, slideVec, accentHex) {
    const basePos = group.position.clone();
    group.traverse((child) => {
      if (child.isMesh) {
        child.userData.unitId = id;
        child.userData.unitLabel = label;
        pickables.push(child);
      }
    });

    units.set(id, {
      id,
      label,
      group,
      basePos,
      targetPos: basePos.clone(),
      slideVec: slideVec || new THREE.Vector3(0, 0, 0),
      accentHex,
      highlightMats: []
    });
  }

  function addLed(parentGroup, x, y, z, colorHex, bucket, radius) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.5,
      roughness: 0.2
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(radius || 0.032, 10, 10), mat);
    led.position.set(x, y, z);
    parentGroup.add(led);
    if (bucket && ledBuckets[bucket]) {
      ledBuckets[bucket].push({ mat, defaultColor: colorHex });
    }
    return mat;
  }

  // ========================================================================
  // 1. PVE SERVER MID-TOWER (Open side-panel cutaway at x = -1.15)
  // ========================================================================
  const towerX = -1.15;
  const towerBaseY = -1.48;
  const TW = 2.6; // width along X (side-view cutaway facing camera!)
  const TH = 2.95; // height
  const TD = 1.25; // depth

  // Non-blocking outer shell (back wall, top, bottom, left rear panel, right front bezel)
  const shellGroup = new THREE.Group();
  shellGroup.position.set(towerX, towerBaseY + TH / 2, 0);
  root.add(shellGroup);

  // Back motherboard tray wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, 0.08), caseInnerMat);
  backWall.position.set(0, 0, -TD / 2 + 0.04);
  shellGroup.add(backWall);

  // Top & Bottom panels
  const topPanel = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.08, 0.1, TD), caseOuterMat);
  topPanel.position.set(0, TH / 2, 0);
  shellGroup.add(topPanel);

  const botPanel = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.08, 0.1, TD), caseOuterMat);
  botPanel.position.set(0, -TH / 2, 0);
  shellGroup.add(botPanel);

  // Left rear IO panel & Right front mesh bezel
  const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, TH, TD), caseOuterMat);
  rearPanel.position.set(-TW / 2, 0, 0);
  shellGroup.add(rearPanel);

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, TH, TD), caseOuterMat);
  frontPanel.position.set(TW / 2, 0, 0);
  shellGroup.add(frontPanel);

  // PSU shroud at bottom-left inside case
  const psuShroud = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.56, TD - 0.18), caseOuterMat);
  psuShroud.position.set(-0.48, -TH / 2 + 0.34, 0);
  shellGroup.add(psuShroud);

  // Front power LED on tower top-right edge
  addLed(shellGroup, TW / 2 + 0.06, TH / 2 - 0.25, 0.35, 0x22c55e, 'pve', 0.036);
  addLed(shellGroup, TW / 2 + 0.06, TH / 2 - 0.38, 0.35, 0x6366f1, 'pve', 0.028);

  // Subtle tower badge plate on PSU shroud
  const towerPlate = createCanvasTexture(['PVE · PROXMOX 9.2', '192.168.100.100'], {
    width: 280,
    height: 76,
    bg: '#161b29',
    border: '#4f46e5',
    color: '#c7d2fe',
    font: '600 20px monospace'
  });
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.32),
    new THREE.MeshBasicMaterial({ map: towerPlate.tex })
  );
  plateMesh.position.set(-0.48, -TH / 2 + 0.34, TD / 2 - 0.075);
  shellGroup.add(plateMesh);

  // ---------- Clickable Component 1: Motherboard + i5-7400 + 32 GB DDR4 ----------
  {
    const g = new THREE.Group();
    g.position.set(towerX - 0.32, towerBaseY + 1.88, -0.34);

    // mATX PCB (ASRock H110M-HDV R3.0)
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.56, 0.06), pcbMat);
    g.add(board);

    // VRM heatsinks + rear IO shield
    const ioShield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.24), metalLight);
    ioShield.position.set(-0.62, 0.32, 0.14);
    g.add(ioShield);

    // Intel CPU cooler heatsink + circular fan
    const heatsink = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 20), metalLight);
    heatsink.rotation.x = Math.PI / 2;
    heatsink.position.set(-0.14, 0.26, 0.16);
    g.add(heatsink);

    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 16), caseOuterMat);
    fanHub.rotation.x = Math.PI / 2;
    fanHub.position.set(-0.14, 0.26, 0.17);
    g.add(fanHub);

    // 2x 16 GB DDR4 RAM sticks (maxed out 32 GB on H110M!)
    const ramMat = new THREE.MeshStandardMaterial({ color: 0x3730a3, metalness: 0.4, roughness: 0.35 });
    [0.32, 0.46].forEach((rx) => {
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.18), ramMat);
      stick.position.set(rx, 0.26, 0.12);
      g.add(stick);
    });

    const boardRim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.45, 1.59, 0.1)),
      new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.25 })
    );
    g.add(boardRim);

    root.add(g);
    registerUnit('pve-cpu', 'PVE · ASRock H110M + i5-7400 + 32 GB DDR4', g, new THREE.Vector3(0, 0, 0.22), 0x4338ca);
    units.get('pve-cpu').highlightMats.push(boardRim.material);
  }

  // ---------- Clickable Component 2: NVIDIA GeForce RTX 3060 12 GB ----------
  {
    const g = new THREE.Group();
    g.position.set(towerX - 0.24, towerBaseY + 1.18, 0.08);

    const shroudMat = new THREE.MeshStandardMaterial({ color: 0x262c38, metalness: 0.55, roughness: 0.34 });
    const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.36, 0.68), shroudMat);
    g.add(gpuBody);

    // Accent strip with RTX 3060 label facing front
    const gpuPlate = createCanvasTexture(['GEFORCE RTX 3060 · 12 GB'], {
      width: 320,
      height: 52,
      bg: '#12221a',
      border: '#10b981',
      color: '#6ee7b7',
      font: '600 18px monospace',
      align: 'center'
    });
    const gpuFront = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.2),
      new THREE.MeshBasicMaterial({ map: gpuPlate.tex })
    );
    gpuFront.position.set(0, 0, 0.345);
    g.add(gpuFront);

    // Backplate heat-fins on top
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.03, 0.64), metalLight);
    fin.position.y = 0.19;
    g.add(fin);

    addLed(g, 0.66, 0.08, 0.345, 0x10b981, 'gpu', 0.028);

    const gpuRim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 0.4, 0.72)),
      new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.3 })
    );
    g.add(gpuRim);

    root.add(g);
    registerUnit('pve-gpu', 'PVE · NVIDIA GeForce RTX 3060 12 GB', g, new THREE.Vector3(0, 0, 0.55), 0x0f766e);
    units.get('pve-gpu').highlightMats.push(gpuRim.material);
  }

  // ---------- Clickable Component 3: SSD 240 GB ZFS (rpool) ----------
  {
    const g = new THREE.Group();
    g.position.set(towerX + 0.76, towerBaseY + 2.2, 0.06);

    const ssdMat = new THREE.MeshStandardMaterial({ color: 0x2c3444, metalness: 0.5, roughness: 0.38 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.16), ssdMat);
    g.add(box);

    const lbl = createCanvasTexture(['KINGSTON 240G', 'ZFS rpool · 32%'], {
      width: 220,
      height: 110,
      bg: '#1c2333',
      border: '#3b82f6',
      color: '#bfdbfe',
      font: '600 20px monospace',
      align: 'center'
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.38),
      new THREE.MeshBasicMaterial({ map: lbl.tex })
    );
    face.position.z = 0.085;
    g.add(face);

    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.72, 0.5, 0.2)),
      new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.25 })
    );
    g.add(rim);

    root.add(g);
    registerUnit('pve-ssd240', 'PVE · SSD 240 GB ZFS (rpool)', g, new THREE.Vector3(0, 0, 0.48), 0x1d4ed8);
    units.get('pve-ssd240').highlightMats.push(rim.material);
  }

  // ---------- Clickable Component 4: SSD 480 GB ext4 (ssd480) ----------
  {
    const g = new THREE.Group();
    g.position.set(towerX + 0.76, towerBaseY + 1.58, 0.06);

    const ssdMat = new THREE.MeshStandardMaterial({ color: 0x2c3444, metalness: 0.5, roughness: 0.38 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.16), ssdMat);
    g.add(box);

    const lbl = createCanvasTexture(['KINGSTON 480G', 'ssd480 · 76%'], {
      width: 220,
      height: 110,
      bg: '#231e36',
      border: '#8b5cf6',
      color: '#ddd6fe',
      font: '600 20px monospace',
      align: 'center'
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.38),
      new THREE.MeshBasicMaterial({ map: lbl.tex })
    );
    face.position.z = 0.085;
    g.add(face);

    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.72, 0.5, 0.2)),
      new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.25 })
    );
    g.add(rim);

    root.add(g);
    registerUnit('pve-ssd480', 'PVE · SSD 480 GB (Dokploy, Hermes, Ollama)', g, new THREE.Vector3(0, 0, 0.48), 0x6d28d9);
    units.get('pve-ssd480').highlightMats.push(rim.material);
  }

  // ---------- Clickable Component 5: 2x 1 TB HDD Mirror Cage (TrueNAS) ----------
  {
    const g = new THREE.Group();
    g.position.set(towerX + 0.74, towerBaseY + 0.44, 0.04);

    // Cage walls + 2 stacked 3.5" drives
    const driveMat = new THREE.MeshStandardMaterial({ color: 0x323946, metalness: 0.6, roughness: 0.36 });
    [-0.18, 0.18].forEach((dy, idx) => {
      const hdd = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.9), driveMat);
      hdd.position.y = dy;
      g.add(hdd);

      const latch = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.07, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 })
      );
      latch.position.set(0, dy - 0.06, 0.46);
      g.add(latch);

      addLed(g, 0.28, dy + 0.05, 0.46, 0xf59e0b, 'hdd', 0.022);
    });

    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.84, 0.72, 0.96)),
      new THREE.LineBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.3 })
    );
    g.add(rim);

    root.add(g);
    registerUnit('pve-hdd', 'PVE · Mirror 2×1 TB HDD (TrueNAS ZFS)', g, new THREE.Vector3(0, 0, 0.52), 0xb45309);
    units.get('pve-hdd').highlightMats.push(rim.material);
  }

  // ========================================================================
  // 2. ROG ZEPHYRUS G14 (Dev Workstation at x = +2.25)
  // ========================================================================
  {
    const g = new THREE.Group();
    g.position.set(2.25, -1.42, 0.25);
    g.rotation.y = -0.32;

    const aluMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.72, roughness: 0.28 });
    const darkKeyMat = new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.75 });

    // Laptop base deck
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 1.48), aluMat);
    base.position.y = 0.06;
    g.add(base);

    // Keyboard recessed area + trackpad
    const kb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.02, 0.72), darkKeyMat);
    kb.position.set(0, 0.125, -0.15);
    g.add(kb);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.015, 0.42), new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.4 }));
    pad.position.set(0, 0.124, 0.45);
    g.add(pad);

    // Hinged display lid tilted back
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.12, -0.72);
    lidPivot.rotation.x = -0.22;
    g.add(lidPivot);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 0.06), aluMat);
    lid.position.set(0, 0.69, 0);
    lidPivot.add(lid);

    // Crisp canvas terminal screen on G14
    g14ScreenState = createCanvasTexture(
      [
        'aaron@g14  Omarchy Linux',
        'CPU: Ryzen 7 5800HS 8C/16T',
        'TS:  100.82.58.68 -> hermes',
        '$ ssh hermes "hermes status"',
        'OK · Claude + Telegram live'
      ],
      {
        width: 420,
        height: 260,
        bg: '#0d1118',
        border: '#1d4ed8',
        color: '#dbeafe',
        lineColors: ['#60a5fa', '#cbd5e1', '#5eead4', '#e2e8f0', '#4ade80'],
        font: '600 18px monospace'
      }
    );

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.98, 1.22),
      new THREE.MeshBasicMaterial({ map: g14ScreenState.tex })
    );
    screen.position.set(0, 0.69, 0.036);
    lidPivot.add(screen);

    addLed(g, 0.94, 0.13, -0.62, 0x3b82f6, 'g14', 0.024);

    const g14Rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.22, 0.18, 1.54)),
      new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.28 })
    );
    g14Rim.position.y = 0.06;
    g.add(g14Rim);

    root.add(g);
    registerUnit('g14', 'Estación Dev · ROG Zephyrus G14 (Omarchy)', g, new THREE.Vector3(0, 0.16, 0.28), 0x1d4ed8);
    units.get('g14').highlightMats.push(g14Rim.material);
  }

  // ========================================================================
  // 3. ROUTER LAN / GATEWAY (192.168.100.1 at x = -3.25)
  // ========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-3.2, -1.3, -0.35);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.28, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.3, roughness: 0.48 })
    );
    g.add(body);

    // Two subtle antennas
    [-0.34, 0.34].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.78, 10), caseOuterMat);
      ant.position.set(ax, 0.48, -0.24);
      g.add(ant);
    });

    // Front status LEDs
    [-0.3, -0.15, 0, 0.15].forEach((lx, i) => {
      addLed(g, lx, 0, 0.37, i === 0 ? 0xf43f5e : 0x22c55e, 'router', 0.022);
    });

    const rLbl = createCanvasTexture(['ROUTER · .1', 'LAN /24'], {
      width: 200,
      height: 68,
      bg: '#23131a',
      border: '#be123c',
      color: '#fecdd3',
      font: '600 18px monospace',
      align: 'center'
    });
    const topL = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.34), new THREE.MeshBasicMaterial({ map: rLbl.tex }));
    topL.rotation.x = -Math.PI / 2;
    topL.position.y = 0.146;
    g.add(topL);

    const rRim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 0.34, 0.78)),
      new THREE.LineBasicMaterial({ color: 0xbe123c, transparent: true, opacity: 0.3 })
    );
    g.add(rRim);

    root.add(g);
    registerUnit('router', 'Red · Router Gateway (192.168.100.1)', g, new THREE.Vector3(0, 0.14, 0.28), 0xbe123c);
    units.get('router').highlightMats.push(rRim.material);
  }

  // ========================================================================
  // 4. PHYSICAL & LOGICAL CABLES (Ethernet LAN + Tailscale Tunnel Arc)
  // ========================================================================
  function addLinkCurve(points, hex, radius, opacity) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, 30, radius || 0.024, 8, false);
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: opacity < 1 ? 0.55 : 0.12,
      transparent: opacity < 1,
      opacity: opacity || 1,
      roughness: 0.45
    });
    root.add(new THREE.Mesh(geo, mat));
    return mat;
  }

  // Physical Cat6 Ethernet: Router (.1) -> PVE rear IO (.100)
  addLinkCurve(
    [
      [-2.75, -1.32, -0.55],
      [-2.62, -1.15, -0.95],
      [-2.48, 0.15, -0.82],
      [-2.42, 0.35, -0.25]
    ],
    0xbe123c,
    0.028,
    1
  );

  // Encrypted Tailscale Mesh Link: G14 <-> PVE (subtle glowing cobalt arc)
  tailscaleBeamMat = addLinkCurve(
    [
      [1.85, -0.55, -0.2],
      [0.95, 1.35, -0.65],
      [-0.25, 1.2, -0.4]
    ],
    0x3b82f6,
    0.02,
    0.65
  );

  // ========================================================================
  // Interaction: Drag Orbit, Wheel Zoom, Raycast Selection
  // ========================================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let selectedId = 'pve-cpu';
  let hoveredId = null;
  let isDragging = false;
  let dragDist = 0;
  let lastX = 0;
  let lastY = 0;

  function selectUnit(id, notify) {
    if (!units.has(id)) return;
    selectedId = id;
    units.forEach((u) => {
      const active = u.id === id;
      u.targetPos.copy(u.basePos);
      if (active) {
        u.targetPos.add(u.slideVec);
      }
      u.highlightMats.forEach((m) => {
        m.opacity = active ? 0.95 : 0.24;
      });
    });
    if (badgeEl) {
      badgeEl.textContent = units.get(id).label;
    }
    if (notify !== false) {
      onSelect(id);
    }
  }

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      return hits[0].object.userData.unitId || null;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      orbit.targetTheta -= dx * 0.0075;
      orbit.targetPhi = Math.max(0.55, Math.min(1.95, orbit.targetPhi - dy * 0.006));
      return;
    }

    const hit = pickAt(e.clientX, e.clientY);
    if (hit !== hoveredId) {
      hoveredId = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (badgeEl) {
        badgeEl.textContent = hit ? units.get(hit).label : units.get(selectedId).label;
      }
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}

    if (dragDist < 6) {
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) {
        selectUnit(hit, true);
      }
    }
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      orbit.targetRadius = Math.max(5.2, Math.min(13.0, orbit.targetRadius + e.deltaY * 0.005));
    },
    { passive: false }
  );

  // Mode / Scenario state visualizer
  function setFaultMode(mode) {
    function setBucket(name, state) {
      (ledBuckets[name] || []).forEach(({ mat, defaultColor }) => {
        if (state === 'off') {
          mat.color.setHex(0x282d38);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else if (state === 'boost') {
          mat.color.setHex(0x34d399);
          mat.emissive.setHex(0x34d399);
          mat.emissiveIntensity = 2.4;
        } else {
          mat.color.setHex(defaultColor);
          mat.emissive.setHex(defaultColor);
          mat.emissiveIntensity = 1.5;
        }
      });
    }

    setBucket('pve', 'ok');
    setBucket('gpu', 'ok');
    setBucket('g14', 'ok');
    setBucket('router', 'ok');
    setBucket('hdd', 'ok');

    if (tailscaleBeamMat) {
      tailscaleBeamMat.opacity = 0.6;
      tailscaleBeamMat.emissiveIntensity = 0.55;
    }

    if (mode === 'dev') {
      if (tailscaleBeamMat) {
        tailscaleBeamMat.opacity = 0.95;
        tailscaleBeamMat.emissiveIntensity = 1.25;
      }
      selectUnit('g14', false);
    } else if (mode === 'ai') {
      setBucket('gpu', 'boost');
      selectUnit('pve-gpu', false);
    } else if (mode === 'reboot') {
      setBucket('pve', 'off');
      setBucket('gpu', 'off');
      setBucket('hdd', 'off');
      if (tailscaleBeamMat) {
        tailscaleBeamMat.opacity = 0.12;
      }
    }
  }

  function setCameraPreset(name) {
    const p = PRESETS[name] || PRESETS.iso;
    orbit.targetTheta = p.theta;
    orbit.targetPhi = p.phi;
    orbit.targetRadius = p.radius;
  }

  function handleResize() {
    const w = parent.clientWidth || 720;
    const h = parent.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(parent);
  }

  selectUnit('pve-cpu', false);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate() {
    requestAnimationFrame(animate);

    const k = prefersReduced ? 0.35 : 0.1;
    orbit.theta += (orbit.targetTheta - orbit.theta) * k;
    orbit.phi += (orbit.targetPhi - orbit.phi) * k;
    orbit.radius += (orbit.targetRadius - orbit.radius) * k;

    camera.position.set(
      target.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta),
      target.y + orbit.radius * Math.cos(orbit.phi),
      target.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta)
    );
    camera.lookAt(target);

    units.forEach((u) => {
      u.group.position.lerp(u.targetPos, prefersReduced ? 0.45 : 0.14);
    });

    renderer.render(scene, camera);
  }
  animate();

  return {
    selectUnit,
    setCameraPreset,
    setFaultMode
  };
}

export { createRackWorkbench };
