/* ==========================================================================
   Homelab Interactive Guide — Live Verified PVE + Dev Workstation Data
   Relevado directo desde pve (Proxmox VE 9.2.3) y dok (Dokploy)
   ========================================================================== */

import { mountLayout } from './layout.js';
import { initSearch } from './search.js';

// ---------- 1. Hardware Real (verificado en vivo en pve y g14) ----------
const HARDWARE = {
  'pve-cpu': {
    slot: 'Servidor · pve',
    status: 'Online · 192.168.100.100',
    title: 'Nodo único Proxmox VE (i5-7400 + 32 GB)',
    summary:
      'Toda la infraestructura corre hoy en una sola PC de escritorio reciclada con Proxmox VE 9.2.3 (kernel 7.0). Aloja 4 VMs configuradas (3 activas y 1 apagada) y 16 contenedores LXC.',
    specs: [
      { label: 'Procesador', value: 'Intel i5-7400 (4C / 4T)' },
      { label: 'Motherboard', value: 'ASRock H110M-HDV R3.0' },
      { label: 'Memoria RAM', value: '31 GiB visibles · 20 GiB usados / 10 GiB disponibles · 32 GB DDR4 nominales' },
      { label: 'Sistema', value: 'Proxmox VE 9.2.3' }
    ],
    detailsTitle: 'Qué coordina este nodo hoy',
    details: [
      'Bridge de red vmbr0 (192.168.100.100/24) + salida IPv6 vía CloudflareWARP para contenedores internos.',
      '3 VMs activas: truenas (101), arr (100) y dokploy (115), más 1 VM dev (123) apagada como alternativa lista para programar directo en Proxmox.',
      '16 LXCs activos cubriendo DNS (AdGuard), túnel público (cloudflared), proxy (NPM), Tailscale, media, fotos y agentes IA.',
      '32 GB es el tope físico de esta mother H110M, suficiente hoy con 10 GiB disponibles.'
    ],
    why:
      'No hace falta comprar servidores caros de rack para arrancar: una PC de escritorio con 32 GB de RAM y Proxmox corre casi veinte servicios en simultáneo sin despeinarse.'
  },
  'pve-gpu': {
    slot: 'GPU · PCIe',
    status: 'Passthrough a CT 102 y CT 111',
    title: 'NVIDIA GeForce RTX 3060 (12 GB VRAM)',
    summary:
      'Placa de video dedicada instalada en el servidor pve y compartida por device passthrough (/dev/nvidia*) con los contenedores Linux de IA local y multimedia.',
    specs: [
      { label: 'Modelo', value: 'GeForce RTX 3060 (GA106)' },
      { label: 'VRAM total', value: '12288 MiB' },
      { label: 'Uso y consumo', value: 'No verificado en esta pasada' }
    ],
    detailsTitle: 'Quién usa la GPU en el homelab',
    details: [
      'CT 111 (Ollama): corre modelos LLM locales sin internet ni costo por token.',
      'CT 102 (Jellyfin): transcodificación por hardware NVENC para streaming fluido + servidor llama.cpp.',
      'Al usar device passthrough hacia LXCs (en lugar de bloquearla en una sola VM), varios contenedores pueden aprovechar la misma placa.'
    ],
    why:
      'Para correr agentes conectados a Claude no necesitás GPU; la RTX 3060 está pensada para sumar modelos locales privados y acelerar video en Jellyfin.'
  },
  'pve-ssd240': {
    slot: 'Disco 1 · ZFS',
    status: 'rpool · 32% usado (71,4 / 220 GB) · 31-dic-2026',
    title: 'Kingston SA400 240 GB (Sistema + ZFS)',
    summary:
      'SSD SATA formateado como pool ZFS (rpool). Contiene Proxmox VE, las VMs livianas de sistema y todos los contenedores LXC de red y monitoreo.',
    specs: [
      { label: 'Modelo', value: 'KINGSTON SA400S37240G' },
      { label: 'Sistema archivos', value: 'ZFS (rpool · ONLINE)' },
      { label: 'Uso real', value: '71,4 GB / 220 GB (32%)' },
      { label: 'Rol', value: 'Proxmox + LXCs base' }
    ],
    detailsTitle: 'Qué vive en este SSD',
    details: [
      'Proxmox VE 9.2 y las imágenes base de los contenedores.',
      'VM arr (30 GB) y disco de sistema de VM truenas (16 GB).',
      'LXCs críticos de red: AdGuard, NPM, Tailscale, cloudflared, Uptime Kuma, Glance, Speedtest, Docmost, SearxNG y Jellyfin.'
    ],
    why:
      'Usar ZFS en el disco principal permite sacar snapshots instantáneos antes de actualizar cualquier contenedor y restaurar en segundos si algo falla.'
  },
  'pve-ssd480': {
    slot: 'Disco 2 · ext4',
    status: 'ssd480 · 80% usado (334 / 440 GB) · 31-dic-2026',
    title: 'Kingston SA400 480 GB (Apps e IA)',
    summary:
      'Segundo SSD SATA dedicado a los volúmenes grandes que escriben seguido: contenedores Docker de Dokploy, el espacio de trabajo de Hermes Agent y modelos de Ollama.',
    specs: [
      { label: 'Modelo', value: 'KINGSTON SA400S37480G' },
      { label: 'Sistema archivos', value: 'ext4 (/mnt/ssd480)' },
      { label: 'Uso real', value: '334 GB / 440 GB (80%)' },
      { label: 'Rol', value: 'Dokploy, Hermes, Ollama' }
    ],
    detailsTitle: 'Volúmenes asignados hoy',
    details: [
      'CT 120 Hermes Agent (100 GB): repositorios, scripts, memoria y perfiles aislados.',
      'VM 115 Dokploy (100 GB): contenedores Docker de producción y bases PostgreSQL/Redis.',
      'CT 111 Ollama (80 GB), CT 108 Immich (20 GB), CT 106 Crafty (16 GB), CT 112 pgmirror (10 GB) y cache de transcode.'
    ],
    why:
      'Separar las escrituras pesadas de Docker y agentes en otro SSD evita desgastar o llenar el disco donde bootea Proxmox.'
  },
  'pve-hdd': {
    slot: 'Discos 3 y 4 · Mirror',
    status: 'Passthrough a VM 101 TrueNAS',
    title: '2× 1 TB HDD en Mirror ZFS (TrueNAS)',
    summary:
      'Dos discos mecánicos de 1 TB (Seagate ST1000VM002 + Toshiba DT01ACA100) pasados por ID directo a la VM TrueNAS en espejo (dato documentado; no se pudo leer zpool status en esta pasada).',
    specs: [
      { label: 'Discos', value: 'Seagate 1 TB + Toshiba 1 TB' },
      { label: 'Redundancia', value: 'ZFS Mirror (documentado, no releído en vivo)' },
      { label: 'Protocolo', value: 'NFS en red interna (.101)' },
      { label: 'Backup externo', value: 'Cloud Sync → Cloudflare R2' }
    ],
    detailsTitle: 'Carpetas exportadas por NFS',
    details: [
      '/mnt/pool-media → montada en Jellyfin (.102) y el stack *arr (.110).',
      '/mnt/immich-nfs → fotos y videos de Immich (.108), sincronizadas también a Cloudflare R2.',
      '/mnt/pool-notes → vault de notas montado directo dentro de Hermes (.120).',
      '/mnt/ollama → almacén compartido de modelos grandes.'
    ],
    why:
      'Centralizar los datos en TrueNAS separa el almacenamiento del cómputo: podés recrear un contenedor LXC de cero y volver a montar sus archivos en segundos.'
  },
  g14: {
    slot: 'Estación Dev · Linux o VM',
    status: 'Online · Red privada Tailscale',
    title: 'PC con Linux o VM en Proxmox (Programación)',
    summary:
      'No necesitás una notebook específica ni una distro en particular: cualquier PC con Linux —o directamente una VM Linux dentro de Proxmox— sirve para programar, correr T3 Code y agentes de código, y operar el servidor por Tailscale (incluso desde el celular).',
    specs: [
      { label: 'Opción 1 (física)', value: 'Cualquier PC o laptop con Linux (Ubuntu, Debian, Arch, etc.)' },
      { label: 'Opción 2 (virtual)', value: 'VM Linux en Proxmox (4 vCPU · 8–12 GB RAM)' },
      { label: 'Ejemplo usado acá', value: 'Laptop Linux (Ryzen 7 · 16 GB RAM)' },
      { label: 'Acceso remoto', value: 'Tailscale + T3 Code (desktop y celular)' }
    ],
    detailsTitle: 'Cómo trabaja junto al servidor pve',
    details: [
      'Conectada a la red privada Tailscale con acceso directo a Hermes (.120), Dokploy (.115), AdGuard y Proxmox sin abrir puertos.',
      'Si preferís no tener una PC prendida aparte, la VM 123 (dev) en Proxmox cumple exactamente el mismo rol dentro del servidor.',
      'Desde el celular (Android/iOS) podés abrir T3 Code conectado a esa PC/VM para lanzar tareas de código, y usar la app oficial de Hermes para tus agentes 24/7.'
    ],
    why:
      'Separar el entorno interactivo de desarrollo de los servicios 24/7 te da orden y libertad: elegís entre tu PC con Linux o una VM en Proxmox. <a href="./entorno-g14.html">Ver alternativas y T3 Code en el celular →</a>'
  },
  router: {
    slot: 'Red · Gateway',
    status: 'LAN 192.168.100.0/24',
    title: 'Router de casa (192.168.100.1)',
    summary:
      'Puerta de enlace actual de la red local conectada a la fibra óptica. No tiene puertos entrantes abiertos: toda la publicación segura se resuelve por túneles salientes desde Proxmox.',
    specs: [
      { label: 'Gateway LAN', value: '192.168.100.1' },
      { label: 'Subred', value: '192.168.100.0/24' },
      { label: 'DNS activo', value: 'AdGuard Home (.116)' },
      { label: 'Puertos abiertos', value: 'Ninguno (0 port-forward)' }
    ],
    detailsTitle: 'Cómo delega inteligencia al homelab',
    details: [
      'El servidor pve entra por cable Ethernet fijo (192.168.100.100) y centraliza DNS en AdGuard (.116).',
      'Cloudflare Tunnel (.109) publica sitios *.aaronmoya.com.ar sin tocar el firewall del router.',
      'Tailscale (.104) permite entrar a toda la LAN desde tu PC con Linux, una VM o el celular aunque estés en 4G o en la oficina.'
    ],
    why:
      'Incluso con el router estándar del proveedor podés montar un homelab completo y seguro: Cloudflare Tunnel y Tailscale eliminan la necesidad de abrir puertos o pedir IP fija.'
  }
};

// ---------- 2. Escenarios reales de operación (1 nodo + G14) ----------
const SCENARIOS = {
  normal: {
    text: 'Operación normal (relevamiento 31-dic-2026): un solo servidor pve sostiene los servicios activos con 20 GiB usados de los 31 GiB visibles de RAM (10 GiB disponibles). El uso de VRAM no se midió en esta pasada.',
    ramPct: 64,
    vramPct: 0,
    readout: 'RAM 20 / 31 GiB (64%) · VRAM sin medición hoy'
  },
  dev: {
    text: 'Programando desde tu PC con Linux, VM dev o T3 Code en el celular: editás código con tus agentes de desarrollo y te conectás por la red privada Tailscale para revisar logs en Hermes (.120), consultar pve o desplegar contenedores en Dokploy (.115).',
    ramPct: 64,
    vramPct: 0,
    readout: 'Escenario ilustrativo · PC Linux / VM ↔ Tailscale ↔ pve'
  },
  ai: {
    text: 'Inferencia IA con la RTX 3060: los agentes en Hermes (.120) usan la cadena opencode-go deepseek-v4.1-flash → Gemini gemini-3-flash-preview → xai-oauth grok-4-fast-non-reasoning → bonsai local, además de Ollama (.111) y llama-server (.102) sobre la RTX 3060 12 GB.',
    ramPct: 64,
    vramPct: 0,
    readout: 'Escenario ilustrativo · cadena Hermes + LLM local'
  },
  reboot: {
    text: 'Punto honesto de tener 1 solo nodo: si reiniciás pve por mantenimiento o se corta la luz, se pausan todos los servicios locales (incluido AdGuard y el túnel). Por eso el paso evolutivo natural a futuro es sumar una UPS y un segundo mini nodo solo para red.',
    ramPct: 0,
    vramPct: 0,
    readout: 'pve reiniciando · 0 / 19 servicios activos (1 nodo)'
  }
};

// ---------- 3. Comparador VM vs LXC vs Docker ----------
const STACKS = {
  vm: {
    title: 'Máquina Virtual (KVM)',
    copy: 'Emula una computadora entera con su propio kernel y discos virtuales. Da el máximo aislamiento y permite pasar discos SATA físicos directo sin intermediarios.',
    overhead: '10–15% CPU/RAM',
    boot: '20–45 segundos',
    layers: [
      { cls: 'is-app', name: 'Sistema operativo completo + apps', meta: 'TrueNAS / Debian' },
      { cls: 'is-isolation', name: 'Kernel propio + hardware emulado (KVM)', meta: 'Aislamiento total' },
      { cls: 'is-hypervisor', name: 'Proxmox VE 9.2 (Hipervisor)', meta: 'Debian + QEMU' },
      { cls: 'is-hw', name: 'Hardware físico pve (i5-7400 · 32 GB)', meta: 'Bare-metal' }
    ],
    example:
      'Hoy corren 3 VMs en pve: truenas (101, 2c/4 GB con los 2×1 TB passthrough), dokploy (115, 4c/6 GB para Docker Swarm) y arr (100, 2c/4 GB). Hay una 4ta VM dev (123) apagada como alternativa lista si preferís programar directo dentro de Proxmox.'
  },
  lxc: {
    title: 'Contenedor Linux (LXC)',
    copy: 'Comparte el kernel Linux de Proxmox pero funciona como un servidor propio con IP fija, sistema de archivos, systemd y límites de RAM. Permite además compartir la GPU RTX 3060 entre varios contenedores.',
    overhead: '2–5% CPU/RAM',
    boot: '2–4 segundos',
    layers: [
      { cls: 'is-app', name: 'Servicio o agente con IP fija (.120)', meta: 'Debian / Ubuntu rootfs' },
      { cls: 'is-isolation', name: 'Namespaces + cgroups (+ /dev/nvidia*)', meta: 'Sin emulación' },
      { cls: 'is-hypervisor', name: 'Proxmox VE 9.2 (Kernel 7.0)', meta: 'Kernel compartido' },
      { cls: 'is-hw', name: 'Hardware físico pve (i5-7400 + RTX 3060)', meta: 'Bare-metal' }
    ],
    example:
      'Es la base de casi todo el homelab: 16 LXCs activos hoy (Hermes .120, AdGuard .116, NPM .103, Tailscale .104, cloudflared .109, Jellyfin .102, Immich .108, Ollama .111, SearxNG .121 y más).'
  },
  docker: {
    title: 'Contenedor Docker (en Dokploy)',
    copy: 'Empaqueta cada app web y sus dependencias en una imagen reproducible con deploy automático desde GitHub. Corre adentro de la VM Dokploy para no ensuciar el host Proxmox.',
    overhead: '< 2% sobre la VM',
    boot: '< 1 segundo',
    layers: [
      { cls: 'is-app', name: 'Apps web + Postgres + Redis + RustDesk', meta: 'Imágenes inmutables' },
      { cls: 'is-isolation', name: 'Docker Swarm + Traefik v3.6 (Dokploy)', meta: 'Deploy vía Git push' },
      { cls: 'is-hypervisor', name: 'VM 115 dokploy (4 vCPU · 6 GB RAM)', meta: '192.168.100.115' },
      { cls: 'is-hw', name: 'Hardware físico pve (SSD 480 GB)', meta: 'Bare-metal' }
    ],
    example:
      'En dok (.115) corren hoy apps web propias, bases PostgreSQL/Redis, herramientas de observabilidad, RustDesk (hbbs/hbbr) y esta misma web (homelab-site).'
  }
};

// ---------- 4. Topología interactiva real ----------
const TOPO_NODES = {
  internet: {
    title: 'Internet + Cloudflare Edge',
    ip: 'WAN pública',
    desc: 'Borde público de Cloudflare: gestiona HTTPS, oculta la IP de casa y recibe el tráfico de los subdominios públicos sin exponer puertos.',
    link: { label: 'Cloudflare Zero Trust', url: 'https://developers.cloudflare.com/cloudflare-one/' }
  },
  router: {
    title: 'Router de casa (Gateway LAN)',
    ip: '192.168.100.1',
    desc: 'Enruta la red local 192.168.100.0/24 sin abrir puertos hacia internet. Todo el DNS local se resuelve contra AdGuard (.116).'
  },
  g14: {
    title: 'Estación de programación (PC Linux o VM)',
    ip: 'Red privada Tailscale',
    desc: 'Cualquier PC con Linux —o una VM Linux dentro de Proxmox— corriendo T3 Code y agentes de código. Se conecta por Tailscale directo a Hermes (.120), Dokploy (.115) y pve (.100), y también podés operarla desde el celular.',
    link: { label: 'Docs de Tailscale', url: 'https://tailscale.com/kb' }
  },
  adguard: {
    title: 'LXC 116 · AdGuard Home (DNS)',
    ip: '192.168.100.116',
    desc: '2 vCPU / 1 GB RAM. Bloquea publicidad y trackers en toda la LAN y resuelve los dominios locales directo hacia NPM (.103).',
    link: { label: 'Script LXC AdGuard', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=adguard' }
  },
  cloudflared: {
    title: 'LXC 109 · cloudflared (Túnel saliente)',
    ip: '192.168.100.109',
    desc: '1 vCPU / 256 MB RAM. Mantiene el túnel HTTPS cifrado hacia Cloudflare sin abrir ningún puerto en el router.',
    link: { label: 'Docs Cloudflare Tunnel', url: 'https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/' }
  },
  npm: {
    title: 'LXC 103 · Nginx Proxy Manager',
    ip: '192.168.100.103',
    desc: '2 vCPU / 1 GB RAM. Reverse proxy central que administra certificados SSL Let\'s Encrypt y enruta subdominios a cada contenedor.',
    link: { label: 'Script LXC NPM', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=nginxproxymanager' }
  },
  tailscale: {
    title: 'LXC 104 · Tailscale (Subnet Router + Exit Node)',
    ip: '192.168.100.104',
    desc: '1 vCPU / 256 MB RAM. Puerta privada WireGuard que expone la red 192.168.100.0/24 a tu PC/VM y tu celular estés donde estés.',
    link: { label: 'Script LXC Tailscale', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=tailscale' }
  },
  truenas: {
    title: 'VM 101 · TrueNAS Community Edition',
    ip: '192.168.100.101',
    desc: '2 vCPU / 4 GB RAM. Controla el mirror ZFS de 2×1 TB (Seagate + Toshiba) y exporta carpetas por NFS a Jellyfin, Immich, Ollama, arr y Hermes.',
    link: { label: 'TrueNAS Community', url: 'https://www.truenas.com/truenas-community-edition/' }
  },
  dokploy: {
    title: 'VM 115 · Dokploy (Docker Swarm + Traefik)',
    ip: '192.168.100.115',
    desc: '4 vCPU / 6 GB RAM (100 GB en ssd480). PaaS self-hosted donde corren apps web en Docker con deploy automático desde GitHub.',
    link: { label: 'Dokploy oficial', url: 'https://dokploy.com' }
  },
  arr: {
    title: 'VM 100 · Stack *arr',
    ip: '192.168.100.110',
    desc: '2 vCPU / 4 GB RAM. Automatización multimedia (Sonarr, Radarr, Prowlarr, Bazarr, Jellyseerr, qBittorrent) guardando sobre el NFS de TrueNAS.',
    link: { label: 'Servarr Wiki', url: 'https://wiki.servarr.com' }
  },
  hermes: {
    title: 'LXC 120 · Hermes Agent + SearxNG',
    ip: '192.168.100.120 · .121',
    desc: '2 vCPU / 6 GB RAM / 100 GB disco + /mnt/notes. Corre los agentes IA 24/7 con DeepSeek (opencode-go), Gemini, Grok (xai-oauth) y bonsai local, app oficial Android/iOS, Telegram opcional, crons y búsqueda web privada vía SearxNG (.121).',
    link: { label: 'Hermes Agent (GitHub)', url: 'https://github.com/NousResearch/hermes-agent' }
  },
  gpuapps: {
    title: 'LXCs con GPU RTX 3060 + Media + Ops',
    ip: '.102 · .108 · .111 · .107 · .113',
    desc: 'Jellyfin (.102) y Ollama (.111) comparten la RTX 3060 12 GB por passthrough; Immich (.108) gestiona fotos; Uptime Kuma (.107), Glance (.113) y Speedtest (.114) monitorean todo.',
    link: { label: 'Proxmox Helper-Scripts', url: 'https://community-scripts.github.io/ProxmoxVE/' }
  }
};

const FLOWS = {
  all: {
    caption: 'Arquitectura real (relevamiento 31-dic-2026): un servidor Proxmox (pve · 192.168.100.100) con los 19 servicios + tu estación de desarrollo (PC con Linux o VM) conectada por Tailscale.',
    nodes: null,
    links: null
  },
  public: {
    caption: 'Tráfico público sin puertos abiertos: entra por Cloudflare, baja por el túnel saliente a cloudflared (.109), pasa por Nginx Proxy Manager (.103) y llega a Dokploy (.115) o al servicio publicado.',
    nodes: ['internet', 'router', 'cloudflared', 'npm', 'dokploy'],
    links: ['l-inet-rt', 'l-cf-inet', 'l-cf-npm', 'l-npm-dok']
  },
  dev: {
    caption: 'Flujo diario de programación: desde tu PC con Linux, una VM dev o T3 Code en el celular abrís túnel WireGuard vía Tailscale (.104) hacia Hermes (.120), Dokploy (.115) o la consola de Proxmox sin exponer nada a internet.',
    nodes: ['g14', 'tailscale', 'hermes', 'dokploy'],
    links: ['l-g14-ts', 'l-ts-hermes', 'l-ts-dok']
  },
  dns: {
    caption: 'DNS local con AdGuard: cualquier dispositivo de la casa consulta a AdGuard (.116) para bloquear trackers y resolver *.aaronmoya.com.ar directo hacia NPM (.103) sin dar la vuelta por internet.',
    nodes: ['router', 'adguard', 'npm'],
    links: ['l-rt-adg', 'l-adg-npm']
  },
  nfs: {
    caption: 'Storage compartido NFS: TrueNAS (.101) administra el mirror 2×1 TB y sirve carpetas por red interna a arr (.110), Jellyfin/Immich/Ollama y las notas montadas en Hermes (.120).',
    nodes: ['truenas', 'arr', 'gpuapps', 'hermes'],
    links: ['l-nfs-arr', 'l-nfs-gpu', 'l-nfs-hermes']
  }
};

// ---------- 4b. Grafo interactivo de flujos con agentes (entorno-g14.html) ----------
const WORKFLOW_NODES = {
  aaron: {
    title: 'Aaron · Entrada desde el celular o la PC',
    tag: 'App móvil · Tailscale',
    desc: 'Disparás un pedido en lenguaje natural desde la app de Grok Bot, la app de Hermes o T3 Code en el celular, sin abrir puertos en el router.'
  },
  grokbot: {
    title: 'Grok Bot · Orquestador de features',
    tag: 'App → Tailscale SSH',
    desc: 'Recibe pedidos complejos ("agregá X funcionalidad a X app"), releva el repositorio, delega trabajo a T3 Code, coordina seguridad, abre el PR y revisa antes de aprobar.'
  },
  t3mobile: {
    title: 'T3 Code en el celular (o web)',
    tag: 'Directo · Red privada Tailscale',
    desc: 'Conectado por Tailscale directo al servidor T3 Code de tu PC con Linux o VM dev. Ideal para pedir un fix concreto en una app y pushear rápido desde la calle.'
  },
  t3worktree: {
    title: 'Threads de T3 en worktree aislado (~/wt)',
    tag: 'PC Linux o VM dev · Git worktree',
    desc: 'Cada pedido corre en una rama y carpeta aislada dentro de ~/wt: releva el código, arma el plan, implementa el cambio y corre pruebas sin ensuciar la rama principal.'
  },
  security: {
    title: 'Revisión, seguridad y pruebas',
    tag: 'Tests · audit · hardening',
    desc: 'Antes de abrir el PR, el flujo de Grok Bot revisa el diff, aplica controles de seguridad (permisos, validación de inputs, secretos) y verifica que los tests pasen.'
  },
  github: {
    title: 'GitHub · Rama, Pull Request y Review',
    tag: 'Push sin force · Review + tu OK',
    desc: 'Sube la rama sin force-push, abre el PR con resumen de cambios, corre review y aprobación. El merge a master siempre requiere confirmación explícita.'
  },
  deploy: {
    title: 'Merge y Deploy en producción',
    tag: 'Dokploy (VM 115) · Vercel',
    desc: 'Una vez aprobado el merge a master, Dokploy reconstruye y despliega automáticamente las apps del homelab (y Vercel en los proyectos externos).'
  },
  hermes: {
    title: 'Hermes Agent · CT 120 (24/7)',
    tag: 'App Android/iOS · 192.168.100.120',
    desc: 'Corre 24/7 en su LXC para operar el homelab desde el celular: agrega películas a Jellyfin, consulta notas en Obsidian, corre crons y también puede derivar tareas de código a T3.'
  },
  arr: {
    title: 'Radarr / Sonarr · Stack *arr (VM 100)',
    tag: 'API interna · 192.168.100.110',
    desc: 'Hermes consulta la API de Radarr/Sonarr para ubicar la película o serie pedida, elegir calidad e idioma y enviarla a la cola de descarga.'
  },
  qbit: {
    title: 'qBittorrent → TrueNAS NFS',
    tag: 'Descarga · Mirror 2×1 TB ZFS',
    desc: 'qBittorrent descarga el archivo y el stack *arr lo renombra y lo mueve ordenado al pool compartido por NFS en TrueNAS (.101).'
  },
  jellyfin: {
    title: 'Jellyfin · CT 102 (RTX 3060 NVENC)',
    tag: 'Media server · 192.168.100.102',
    desc: 'Detecta el nuevo archivo en el NFS, baja metadatos y deja la película lista para reproducir con transcodificación por hardware en la RTX 3060.'
  }
};

const WORKFLOW_SCENARIOS = {
  all: {
    badge: 'Vista general',
    tone: 'signal',
    text: 'Tres puertas de entrada desde el celular o la PC conectadas en un solo grafo: código y deploy arriba, automatización del homelab abajo. Tocá un ejemplo o cualquier nodo.',
    nodes: null,
    edges: null,
    defaultNode: 't3worktree',
    steps: []
  },
  grok: {
    badge: 'Ej. 1 · App → Grok Bot',
    tone: 'compute',
    text: '“Agregá filtro por fecha y exportación CSV a la app de gastos” — Grok Bot releva, implementa en T3, revisa, aplica seguridad, abre PR y deja todo aprobado para tu OK.',
    nodes: ['aaron', 'grokbot', 't3worktree', 'security', 'github', 'deploy'],
    edges: ['e-aaron-grok', 'e-grok-wt', 'e-wt-sec', 'e-sec-gh', 'e-gh-deploy'],
    defaultNode: 'grokbot',
    steps: [
      { node: 'aaron', label: 'Pedido en la app' },
      { node: 'grokbot', label: 'Releva y orquesta' },
      { node: 't3worktree', label: 'Implementa en ~/wt' },
      { node: 'security', label: 'Revisa y aplica seguridad' },
      { node: 'github', label: 'Abre PR y aprueba' },
      { node: 'deploy', label: 'Merge + Deploy' }
    ]
  },
  hermes: {
    badge: 'Ej. 2 · App de Hermes',
    tone: 'net',
    text: '“Agregá Interstellar a Jellyfin” — Hermes ejecuta todo en cadena en el homelab: busca en Radarr, descarga con qBittorrent, guarda en TrueNAS y la deja lista en Jellyfin.',
    nodes: ['aaron', 'hermes', 'arr', 'qbit', 'jellyfin'],
    edges: ['e-aaron-hermes', 'e-hermes-arr', 'e-arr-qbit', 'e-qbit-jelly'],
    defaultNode: 'hermes',
    steps: [
      { node: 'aaron', label: 'Pide la película' },
      { node: 'hermes', label: 'Hermes interpreta' },
      { node: 'arr', label: 'Radarr busca y encola' },
      { node: 'qbit', label: 'Descarga a TrueNAS' },
      { node: 'jellyfin', label: 'Lista en Jellyfin' }
    ]
  },
  t3: {
    badge: 'Ej. 3 · T3 Code móvil',
    tone: 'signal',
    text: '“Arreglá el bug del login en mobile y pusheá” — directo desde la app de T3 Code en el celular, el thread corrige en ~/wt y pushea la rama lista para review y deploy.',
    nodes: ['aaron', 't3mobile', 't3worktree', 'github', 'deploy'],
    edges: ['e-aaron-t3', 'e-t3-wt', 'e-wt-gh', 'e-gh-deploy'],
    defaultNode: 't3mobile',
    steps: [
      { node: 'aaron', label: 'Abre T3 en el celular' },
      { node: 't3mobile', label: 'Conecta por Tailscale' },
      { node: 't3worktree', label: 'Aplica fix + tests' },
      { node: 'github', label: 'Push de rama' },
      { node: 'deploy', label: 'Merge + Deploy' }
    ]
  }
};

// ---------- 5. Inventario REAL relevado en vivo desde pve ----------
const SERVICES = [
  { id: '100', name: 'arr', kind: 'VM', state: 'running', ip: '192.168.100.110', spec: '2c / 4 GB · 30 GB ZFS', role: 'Sonarr, Radarr, Prowlarr, Bazarr, Jellyseerr y qBittorrent.', logo: 'media', links: [{ label: 'Sonarr', url: 'https://sonarr.tv', logo: 'sonarr' }, { label: 'Radarr', url: 'https://radarr.video', logo: 'radarr' }, { label: 'qBit', url: 'https://www.qbittorrent.org', logo: 'qbittorrent' }] },
  { id: '101', name: 'truenas', kind: 'VM', state: 'running', ip: '192.168.100.101', spec: '2c / 4 GB · 2×1 TB HDD', role: 'TrueNAS CE: storage NFS en mirror ZFS + Cloud Sync a Cloudflare R2.', logo: 'truenas', links: [{ label: 'TrueNAS', url: 'https://www.truenas.com/truenas-community-edition/' }] },
  { id: '115', name: 'dokploy', kind: 'VM', state: 'running', ip: '192.168.100.115', spec: '4c / 6 GB · 100 GB SSD', role: 'Docker Swarm + Traefik: apps web propias, bases Postgres/Redis, RustDesk y esta landing.', logo: 'dokploy', links: [{ label: 'Dokploy', url: 'https://dokploy.com', logo: 'dokploy' }, { label: 'Docker', url: 'https://www.docker.com', logo: 'docker' }] },
  { id: '123', name: 'dev', kind: 'VM', state: 'stopped', ip: 'Sin IP (apagada)', spec: '4c / 12 GB · 80 GB SSD', role: 'VM Linux dev de respaldo: alternativa lista para programar y correr T3 Code directo en Proxmox sin otra PC.', logo: 'terminal', links: [{ label: 'Ubuntu Server', url: 'https://ubuntu.com/download/server' }] },
  { id: '102', name: 'jellyfin', kind: 'LXC', state: 'running', ip: '192.168.100.102', spec: '2c / 2 GB + RTX 3060', role: 'Media server con transcodificación por hardware + servidor llama.cpp.', logo: 'jellyfin', links: [{ label: 'Jellyfin', url: 'https://jellyfin.org' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=jellyfin' }] },
  { id: '103', name: 'nginxproxymanager', kind: 'LXC', state: 'running', ip: '192.168.100.103', spec: '2c / 1 GB · 8 GB ZFS', role: 'Reverse proxy central con certificados SSL Let\'s Encrypt para subdominios internos y públicos.', logo: 'nginx', links: [{ label: 'NPM', url: 'https://nginxproxymanager.com' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=nginxproxymanager' }] },
  { id: '104', name: 'tailscale', kind: 'LXC', state: 'running', ip: '192.168.100.104', spec: '1c / 256 MB · 2 GB ZFS', role: 'Subnet router y exit node WireGuard para entrar a la LAN desde tu PC/VM o el celular.', logo: 'tailscale', links: [{ label: 'Tailscale', url: 'https://tailscale.com' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=tailscale' }] },
  { id: '105', name: 'docmost', kind: 'LXC', state: 'running', ip: '192.168.100.105', spec: '2c / 1 GB · 8 GB ZFS', role: 'Wiki interna y documentación técnica self-hosted.', logo: 'docmost', links: [{ label: 'Docmost', url: 'https://docmost.com' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=docmost' }] },
  { id: '106', name: 'crafty-controller', kind: 'LXC', state: 'running', ip: '192.168.100.106', spec: '2c / 2 GB · 16 GB SSD', role: 'Panel web para levantar y administrar servidores de Minecraft.', logo: 'crafty', links: [{ label: 'Crafty', url: 'https://craftycontrol.com' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=crafty-controller' }] },
  { id: '107', name: 'uptimekuma', kind: 'LXC', state: 'running', ip: '192.168.100.107', spec: '1c / 512 MB · 4 GB ZFS', role: 'Monitoreo 24/7 de servicios y alertas automáticas por Telegram.', logo: 'uptimekuma', links: [{ label: 'Uptime Kuma', url: 'https://github.com/louislam/uptime-kuma' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=uptimekuma' }] },
  { id: '108', name: 'immich', kind: 'LXC', state: 'running', ip: '192.168.100.108', spec: '2c / 2.5 GB · NFS', role: 'Backup self-hosted de fotos y videos con almacenamiento en TrueNAS + R2.', logo: 'immich', links: [{ label: 'Immich', url: 'https://immich.app' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=immich' }] },
  { id: '109', name: 'cloudflared', kind: 'LXC', state: 'running', ip: '192.168.100.109', spec: '1c / 256 MB · 2 GB ZFS', role: 'Túnel cifrado saliente hacia Cloudflare para exponer webs sin abrir puertos.', logo: 'cloudflare', links: [{ label: 'Cloudflare', url: 'https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=cloudflared' }] },
  { id: '111', name: 'ollama', kind: 'LXC', state: 'running', ip: '192.168.100.111', spec: '4c / 8 GB + RTX 3060', role: 'Inferencia local de modelos LLM con 80 GB en ssd480 y modelos en NFS.', logo: 'ollama', links: [{ label: 'Ollama', url: 'https://ollama.com' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=ollama' }] },
  { id: '112', name: 'pgmirror', kind: 'LXC', state: 'running', ip: '192.168.100.112', spec: '1c / 384 MB · IPv6 WARP', role: 'Réplica local automática de bases de datos PostgreSQL alojadas en la nube.', logo: 'pgmirror', links: [{ label: 'PostgreSQL', url: 'https://www.postgresql.org' }] },
  { id: '113', name: 'glance', kind: 'LXC', state: 'running', ip: '192.168.100.113', spec: '1c / 256 MB · 2 GB ZFS', role: 'Dashboard unificado del homelab con widgets y métricas.', logo: 'glance', links: [{ label: 'Glance', url: 'https://github.com/glanceapp/glance' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=glance' }] },
  { id: '114', name: 'speedtest-tracker', kind: 'LXC', state: 'running', ip: '192.168.100.114', spec: '1c / 512 MB · 4 GB ZFS', role: 'Mide velocidad real y latencia de la conexión a internet periódicamente.', logo: 'speedtest', links: [{ label: 'Speedtest Tracker', url: 'https://docs.speedtest-tracker.dev' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=speedtest-tracker' }] },
  { id: '116', name: 'adguard', kind: 'LXC', state: 'running', ip: '192.168.100.116', spec: '2c / 1 GB · 8 GB ZFS', role: 'DNS principal de la red: bloquea ads/trackers y resuelve dominios locales.', logo: 'adguard', links: [{ label: 'AdGuard Home', url: 'https://adguard.com/en/adguard-home/overview.html' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=adguard' }] },
  { id: '120', name: 'hermes', kind: 'LXC', state: 'running', ip: '192.168.100.120', spec: '2c / 6 GB · 100 GB SSD', role: 'Hermes Agent 24/7 con perfiles aislados, app Android/iOS, Telegram opcional, crons y /mnt/notes.', logo: 'hermes', links: [{ label: 'Hermes Agent', url: 'https://github.com/NousResearch/hermes-agent' }, { label: 'OpenCode', url: 'https://opencode.ai', logo: 'opencode' }] },
  { id: '121', name: 'searxng', kind: 'LXC', state: 'running', ip: '192.168.100.121', spec: '1c / 512 MB · 8 GB ZFS', role: 'Metabuscador privado que consultan los agentes IA sin rastreo ni límites.', logo: 'searxng', links: [{ label: 'SearxNG', url: 'https://docs.searxng.org' }, { label: 'LXC Script', url: 'https://community-scripts.github.io/ProxmoxVE/scripts?id=searxng' }] },
  { id: '122', name: 'blog', kind: 'LXC', state: 'running', ip: '192.168.100.122', spec: '1c / 512 MB · 8 GB ZFS', role: 'Entorno local de desarrollo y preview del blog técnico.', logo: 'blog', links: [{ label: 'Astro', url: 'https://astro.build' }] }
];

// ---------- 6. Guía interactiva Hermes Agent (5 pasos) ----------
const HERMES_STEPS = [
  {
    num: '01',
    shortTitle: 'Crear el LXC en Proxmox',
    shortSub: '2 vCPU, 2–6 GB RAM, Ubuntu/Debian',
    title: 'Crear un contenedor LXC dedicado para Hermes',
    meta: 'Host Proxmox · ~2 minutos',
    logos: ['proxmox'],
    desc: 'Para correr agentes conectados a Claude no necesitás GPU ni un servidor gigante. Podés arrancar con 2 vCPU y 2 GB de RAM (en este homelab CT 120 tiene 2 vCPU, 6 GB RAM y 100 GB de disco para alojar varios repos y scripts).',
    codeLabel: 'Consola de Proxmox (pve)',
    code: `# 1. Descargar plantilla Ubuntu 24.04 en Proxmox (si no la tenés)
pveam update
pveam download local ubuntu-24.04-standard_24.04-2_amd64.tar.zst

# 2. Crear el contenedor LXC 120 con IP fija en tu LAN
pct create 120 local:vztmpl/ubuntu-24.04-standard_24.04-2_amd64.tar.zst \\
  --hostname hermes --cores 2 --memory 2048 --swap 512 \\
  --rootfs local-zfs:20 \\
  --net0 name=eth0,bridge=vmbr0,ip=192.168.100.120/24,gw=192.168.100.1 \\
  --unprivileged 1 --features nesting=1 --onboot 1

# 3. Arrancarlo y entrar a su terminal
pct start 120 && pct enter 120`,
    note: 'Si todavía no tenés Proxmox, podés saltear este paso y correr los pasos 2 a 5 directo en una Mini PC con Ubuntu Server, una notebook vieja o un VPS económico.'
  },
  {
    num: '02',
    shortTitle: 'Instalar Hermes Agent',
    shortSub: 'Instalador oficial + wizard inicial',
    title: 'Instalar Hermes Agent dentro del contenedor',
    meta: 'LXC 120 · Usuario dedicado (no root)',
    logos: ['hermes'],
    desc: 'Creamos un usuario normal para el agente (buena práctica de seguridad) y ejecutamos el instalador oficial de Nous Research, que prepara Python, uv y el comando hermes automáticamente.',
    codeLabel: 'Dentro del LXC hermes',
    code: `# Crear usuario dedicado y herramientas básicas
apt update && apt install -y curl git sudo sqlite3
adduser --disabled-password --gecos "" hermes
usermod -aG sudo hermes
su - hermes

# Instalar Hermes Agent
curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash
source ~/.bashrc

# Verificar instalación y correr el asistente inicial
hermes --version
hermes setup`,
    note: 'Toda la configuración y skills de Hermes viven en archivos de texto plano dentro de ~/.hermes/. Eso hace que respaldarlos en un repo privado de GitHub sea trivial.'
  },
  {
    num: '03',
    shortTitle: 'Conectar el modelo (OAuth o API)',
    shortSub: 'OpenAI, Claude, Gemini, OpenCode o local',
    title: 'Elegir el cerebro: suscripción por OAuth, API Key o local',
    meta: '25+ proveedores · hermes login / model',
    logos: ['openai', 'claude', 'gemini', 'opencode'],
    desc: 'No hace falta usar Claude ni pagar API obligatoriamente. Hermes soporta login OAuth con suscripciones (como ChatGPT Plus vía OpenAI Codex, Qwen, Nous Portal o SuperGrok), planes como OpenCode Go/Zen, API keys con capa gratis (Gemini AI Studio), OpenRouter o modelos locales en Ollama.',
    codeLabel: 'Elegí la opción que tengas hoy en Hermes',
    code: `# Opción A: Usar tu suscripción de ChatGPT Plus/Pro (OAuth sin pagar API)
hermes login --provider openai-codex

# Opción B: Probar gratis sin tarjeta (Nous Portal o Qwen OAuth)
hermes login --provider nous        # o --provider qwen-oauth

# Opción C: API Key (Claude, Gemini con capa gratis, OpenCode o OpenRouter)
# Guardá la que uses en ~/.hermes/.env (chmod 600) y elegí el modelo:
hermes model                        # menú interactivo de proveedor y modelo
hermes doctor                       # verifica que el proveedor responda OK`,
    note: 'Claude Pro / Claude Code (~ARS 33.000/mes) y Antigravity están limitados a sus clientes oficiales (Anthropic suele bloquear OAuth de terceros con 401/429). Si querés Claude 24/7 en Hermes, usá Anthropic API Key con tope mensual, OpenCode Go/Zen o OpenRouter; si ya pagás ChatGPT Plus, openai-codex entra directo por OAuth.'
  },
  {
    num: '04',
    shortTitle: 'Perfiles hablando con Hermes',
    shortSub: 'Sin editar archivos a mano',
    title: 'Crear perfiles y subagentes hablándole a Hermes',
    meta: '~/.hermes/profiles/<nombre>/',
    logos: ['hermes'],
    desc: 'No necesitás un servidor nuevo por cada agente ni editar archivos a mano. Le pedís a Hermes que cree perfiles aislados y él arma la carpeta con su SOUL.md, memoria y skills. Cada perfil queda separado para que tus finanzas no se mezclen con el código de tus proyectos.',
    codeLabel: 'Mensajes para Hermes (app móvil, web, Telegram o terminal)',
    code: `# Opción 1: hablarle directo desde la app de Hermes (Android/iOS) o Telegram
"Creá un perfil llamado finanzas con su propio SOUL.md.
Registrá cada gasto en ~/finanzas/gastos.db con fecha, monto,
categoría y medio de pago. No inventes saldos ni guardes
datos de tarjetas. Avisame si supero el 85% del presupuesto."

# Opción 2: crear el perfil desde la terminal y configurarlo charlando
hermes -p finanzas setup

# Y para el segundo agente:
"Creá un perfil llamado proyectos con reglas para revisar
tests y PRs de ~/projects. Nunca hagas push ni merge sin mi OK."`,
    note: 'Si querés ver o respaldar lo que Hermes creó, los archivos quedan en ~/.hermes/profiles/<nombre>/ (SOUL.md, config.yaml, skills, memoria). Pero el día a día es conversar, no editar YAML.'
  },
  {
    num: '05',
    shortTitle: 'App móvil, Telegram y Crons',
    shortSub: 'Android/iOS, web o Telegram 24/7',
    title: 'Usarlo desde la app Android/iOS (o Telegram) y programar rutinas',
    meta: 'App oficial · Gateway systemd · Cron nativo',
    logos: ['hermes', 'tailscale', 'telegram'],
    desc: 'No hace falta crear un bot de Telegram sí o sí: Hermes tiene app oficial para Android e iOS (y web UI por Tailscale) para hablar con tus perfiles y recibir avisos en el celular. Si además querés Telegram, el gateway te deja sumarlo como canal opcional y correr crons 24/7.',
    codeLabel: 'Servicio 24/7, conexión móvil y cron de finanzas',
    code: `# 1. Instalar el servicio persistente de Hermes (sobrevive a reinicios)
hermes gateway install

# 2. En el celular (Android o iOS): instalás la app oficial de Hermes
#    y la conectás a tu servidor sobre Tailscale (sin abrir puertos).

# 3. (Opcional) Si también querés bot de Telegram:
hermes gateway setup

# 4. Programar chequeo diario de gastos a las 08:00
hermes -p finanzas cron add "resumen-gastos" \\
  --schedule "0 8 * * *" \\
  --prompt "Revisá nuevos movimientos en ~/finanzas. Si hay gastos sin etiquetar, enviame un resumen corto para categorizarlos."

# 5. Listar crons activos
hermes -p finanzas cron list`,
    note: 'Con Tailscale en tu homelab y en el teléfono entrás tanto a la app de Hermes (para agentes 24/7) como a T3 Code móvil (para tareas de programación en tu PC Linux o VM) sin abrir un solo puerto en tu router.'
  }
];

// ---------- 7. Ejemplos de Perfiles Hermes ----------
const PROFILES = {
  finanzas: {
    tree: `~/.hermes/profiles/finanzas/
├── config.yaml      # modelo: deepseek-v4.1-flash
├── SOUL.md          # reglas de categorización y alertas
├── skills/
│   └── gastos-sync/ # script Python para leer movimientos
└── memory/          # presupuestos y categorías recurrentes`,
    config: `model:
  provider: opencode-go
  default: deepseek-v4.1-flash
cron:
  - name: sync-movimientos-diario
    schedule: "0 8 * * *"
    delivery: app  # o telegram (opcional)`,
    userMsg: 'Cargá $18.400 en supermercado con débito y decime cuánto me queda del presupuesto de comida este mes.',
    botMsg:
      'Anotado en <code>~/finanzas/gastos.db</code> (categoría: Comida · débito). Llevás $142.900 gastados sobre un tope de $220.000, te quedan $77.100 para los próximos 11 días.'
  },
  proyectos: {
    tree: `~/.hermes/profiles/proyectos/
├── config.yaml      # modelo: deepseek-v4.1-flash
├── SOUL.md          # convenciones git, tests, no pushear sin ok
├── skills/
│   └── deploy-check/# verifica sitio en vivo tras deploy
└── memory/          # mapa de repos en ~/projects`,
    config: `model:
  provider: opencode-go
  default: deepseek-v4.1-flash
cron:
  - name: backup-config-github
    schedule: "0 10 * * *"
    delivery: app  # o telegram (opcional)`,
    userMsg: '@proyectos revisá si los tests de ~/projects/mi-api pasan en main y preparame un resumen de los PRs abiertos.',
    botMsg:
      'Corrí <code>pytest</code> en <code>~/projects/mi-api</code>: 42/42 OK (1.8 s). Tenés 1 PR abierto (#14 refactor auth) pendiente de review. No hice push ni merge; avisame si querés que revise el diff.'
  }
};

// ---------- 8. Guía DIY paso a paso: armar todo en tu propia PC ----------
const AGENT_DIY_PROMPT = `Acabo de instalar Proxmox VE en mi homelab (IP: <IP-DE-TU-PROXMOX>, ej. 192.168.100.100) y ya tengo acceso por SSH como root. Quiero que me ayudes a armar todo el homelab paso a paso desde acá.

Reglas de trabajo:
- Vamos de a UN paso por vez. Antes de tocar red, discos o firewall, explicame qué vas a hacer y esperá mi confirmación.
- Al terminar cada paso, verificá que funcione con un comando real (estado del servicio, IP o respuesta) antes de pasar al siguiente.
- Si necesitás un dato mío (IP de la LAN, subred, dominio, tokens o proveedor de IA), preguntámelo en ese paso. No expongas puertos en el router ni inventes credenciales.

Plan paso a paso:
1. SSH sin contraseña y relevamiento:
   - Guiame en mi PC para generar una clave SSH (ssh-keygen -t ed25519), copiarla con ssh-copy-id y crear el alias "pve" en ~/.ssh/config.
   - Conectate con "ssh pve", relevá CPU, RAM, discos, red y versión (pveversion), y si hace falta corré el post-install de repos gratuitos de Proxmox.

2. Red privada (Tailscale) + DNS local (AdGuard Home):
   - Creá un LXC liviano para Tailscale (1 vCPU, 256 MB RAM), conectalo a mi cuenta y anunciá mi subred LAN (--advertise-routes=<SUBRED> --accept-dns=false). Avisame para aprobar la ruta.
   - (Opcional) Levantá un LXC de AdGuard Home (2 vCPU, 1 GB RAM) para probarlo primero como DNS en mi PC.

3. Acceso HTTPS sin abrir puertos (NPM + Cloudflare Tunnel con cloudflared):
   - Si uso dominio propio, creá un LXC para Nginx Proxy Manager y otro mínimo (256 MB RAM) con el demonio cloudflared (el conector local de Cloudflare Tunnel) usando el token de Cloudflare Zero Trust que te voy a pasar.

4. Apps web con Dokploy:
   - Creá una VM Ubuntu Server 24.04 (4 vCPU, 4-6 GB RAM, 60-100 GB disco, IP fija) e instalá Dokploy. Verificá que el panel responda en el puerto 3000.

5. Agente 24/7 con Hermes Agent:
   - Creá un LXC Ubuntu 24.04 (2 vCPU, 2-6 GB RAM, 20+ GB disco, IP fija) con usuario dedicado no-root "hermes".
   - Instalá Hermes Agent (NousResearch/hermes-agent), ayudame a conectar mi proveedor de IA (OAuth o API key), dejá el gateway activo como servicio y guiame para conectarlo a la app móvil (o Telegram opcional).

6. Cerebro digital (Obsidian) y backups:
   - Ayudame a montar o sincronizar mi carpeta de notas Markdown en /mnt/notes dentro del LXC de Hermes.
   - Configurá backups automáticos en Proxmox (vzdump con zstd) y probemos un primer backup manual exitoso.

Empecemos por el Paso 1: pedime la IP de mi Proxmox y guiame para dejar andando "ssh pve".`;

const DIY_PHASES = [
  {
    num: '01',
    shortTitle: 'Preparar PC, BIOS y pendrive',
    shortSub: 'Hardware + ISO de Proxmox (~15 min)',
    title: 'Preparar la PC, el BIOS y el pendrive de arranque',
    meta: 'Fase 1 de 7 · ~15 minutos · En tu PC actual',
    logos: ['proxmox'],
    summary:
      'Antes de instalar nada, dejás lista la PC que va a quedar prendida 24/7. Sirve una PC de escritorio vieja, una Mini PC usada o incluso una notebook en desuso conectada por cable de red al router.',
    actions: [
      '<strong>Conectá por cable Ethernet</strong> la PC al router (Proxmox no está pensado para WiFi). Solo necesitás monitor y teclado durante los primeros 15 minutos.',
      '<strong>Entrá al BIOS/UEFI</strong> (F2, Supr o F10 al encender) y activá <strong>Virtualización</strong> (<code>Intel VT-x</code> o <code>AMD-V</code> / <code>SVM</code>).',
      'Activá también <strong>Restore on AC Power Loss → Power On</strong> para que el servidor vuelva a encender solo si se corta la luz.',
      'Descargá la ISO oficial de <a href="https://www.proxmox.com/en/downloads" target="_blank" rel="noopener noreferrer"><strong>Proxmox VE</strong></a> y grabala en un pendrive de 8 GB con <a href="https://etcher.balena.io/" target="_blank" rel="noopener noreferrer"><strong>Balena Etcher</strong></a> o <a href="https://rufus.ie/" target="_blank" rel="noopener noreferrer"><strong>Rufus</strong></a> (modo DD).'
    ],
    codeLabel: 'Alternativa desde Linux/macOS para grabar el pendrive',
    code: `# Reemplazá /dev/sdX por tu pendrive (revisá primero con lsblk)
sudo dd bs=4M if=proxmox-ve_8.x.iso of=/dev/sdX status=progress conv=fdatasync`,
    verify:
      'Listo cuando la PC bootea desde el pendrive y ves la pantalla azul de bienvenida "Install Proxmox VE (Graphical)".'
  },
  {
    num: '02',
    shortTitle: 'Instalar Proxmox VE',
    shortSub: 'IP fija + consola web :8006 (~20 min)',
    title: 'Instalar Proxmox VE y dejarlo sin monitor',
    meta: 'Fase 2 de 7 · ~20 minutos · En el servidor',
    logos: ['proxmox'],
    summary:
      'El instalador borra el SSD elegido y deja Proxmox andando en unos minutos. A partir del primer reinicio ya podés desconectar el monitor y administrar todo desde el navegador de tu notebook.',
    actions: [
      'Elegí el SSD principal (si tenés 1 solo disco, <code>ext4</code> o <code>ZFS RAID0</code> funciona perfecto; si tenés 2 iguales, <code>ZFS RAID1</code> te da espejo).',
      'Configurá zona horaria (<code>America/Argentina/Buenos_Aires</code>) y una contraseña segura para <code>root</code>.',
      'Asignale una <strong>IP fija fuera del DHCP del router</strong>: por ejemplo <code>192.168.100.100/24</code>, gateway <code>192.168.100.1</code> y DNS <code>1.1.1.1</code>.',
      'Al reiniciar, abrí <code>https://192.168.100.100:8006</code> desde tu PC diaria, entrá en <strong>Shell</strong> y corré el <a href="https://community-scripts.github.io/ProxmoxVE/scripts?id=post-pve-install" target="_blank" rel="noopener noreferrer">script post-instalación</a> para habilitar actualizaciones gratuitas.'
    ],
    codeLabel: 'Shell de Proxmox (habilitar repos gratuitos y quitar aviso)',
    code: `bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/tools/pve/post-pve-install.sh)"`,
    verify:
      'Listo cuando entrás por navegador a https://<IP-servidor>:8006 con usuario root, ves el resumen de CPU/RAM y no aparecen errores al correr apt update.'
  },
  {
    num: '★',
    isSecret: true,
    shortTitle: 'Paso súper secreto!',
    shortSub: 'Conectá Claude Code por SSH y pedile el resto',
    title: 'Paso súper secreto!: dejá que Claude Code arme el resto por vos',
    meta: 'Atajo con IA · Apenas tenés Proxmox + SSH',
    logos: ['claude', 'proxmox', 'terminal'],
    summary:
      'Una vez que ya tenés el servidor con Proxmox y SSH andando (al terminar la Fase 2), no hace falta seguir pegando cada comando a mano. Abrís Claude Code en tu PC diaria, le pedís que te ayude a conectarte por SSH al servidor y a partir de ahí le vas pidiendo todo lo demás en lenguaje natural.',
    actions: [
      '<strong>Abrí Claude Code en tu PC</strong> (también funciona igual con OpenCode, Codex o T3 Code desde tu terminal).',
      '<strong>Conectate por SSH con su ayuda:</strong> pasale la IP fija de tu Proxmox (ej. <code>192.168.100.100</code>) y pedile que te guíe para generar tu clave con <code>ssh-keygen</code>, copiarla con <code>ssh-copy-id</code> y guardar un alias en <code>~/.ssh/config</code> (como <code>ssh pve</code>).',
      '<strong>Pedile el resto del homelab paso a paso:</strong> apenas pueda conectarse por SSH, le vas pidiendo cada cosa —Tailscale, AdGuard Home, Nginx Proxy Manager, Cloudflare Tunnel, Dokploy, Hermes Agent y backups— y él revisa discos, IPs y logs en vivo.',
      '<strong>Regla de seguridad:</strong> pedile siempre que te explique qué va a tocar antes de cambiar red, discos o firewall, y que verifique cada servicio al terminar.'
    ],
    copyLabel: 'Copiar pasos para el agente',
    codeLabel: 'Pasos completos para pegar en Claude Code (u otro agente)',
    code: AGENT_DIY_PROMPT,
    verify:
      'Listo cuando corrés <code>ssh pve "pveversion"</code> sin contraseña y Claude Code te devuelve el estado real de tu servidor Proxmox listo para tu próximo pedido.'
  },
  {
    num: '03',
    shortTitle: 'Red privada: Tailscale + AdGuard',
    shortSub: 'Entrar desde afuera sin abrir puertos (~15 min)',
    title: 'Levantar Tailscale y AdGuard Home en 2 LXCs',
    meta: 'Fase 3 de 7 · ~15 minutos · Shell de Proxmox',
    logos: ['tailscale', 'adguard'],
    summary:
      'Con los scripts comunitarios de Proxmox levantás contenedores listos en 1 minuto. Tailscale te deja entrar al homelab desde el celular o el trabajo; AdGuard bloquea publicidad en toda tu casa.',
    actions: [
      'Corré el script de <a href="https://community-scripts.github.io/ProxmoxVE/scripts?id=tailscale" target="_blank" rel="noopener noreferrer"><strong>Tailscale</strong></a> en la Shell de Proxmox (crea un LXC mínimo de 256 MB RAM).',
      'Iniciá sesión con tu cuenta gratis de <a href="https://tailscale.com" target="_blank" rel="noopener noreferrer">Tailscale</a> y activá la ruta de tu LAN para ver todas las IPs internas desde afuera.',
      'Aprobá la subred en <code>login.tailscale.com → Machines → Edit route settings</code>.',
      'Opcional en el mismo paso: corré el script de <a href="https://community-scripts.github.io/ProxmoxVE/scripts?id=adguard" target="_blank" rel="noopener noreferrer"><strong>AdGuard Home</strong></a> y poné su IP como DNS en tu router (o primero solo en tu notebook para probar).'
    ],
    codeLabel: 'Shell de Proxmox (crear LXC Tailscale y anunciar la LAN)',
    code: `# 1. Crear LXC de Tailscale (usá valores por defecto)
bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/tailscale.sh)"

# 2. Adentro del LXC nuevo, conectar y compartir tu red local:
tailscale up --advertise-routes=192.168.100.0/24 --accept-dns=false

# 3. (Opcional) Crear LXC de AdGuard Home
bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/adguard.sh)"`,
    verify:
      'Listo cuando desconectás el WiFi del celular (4G), activás la app de Tailscale y podés abrir la consola de Proxmox en https://<IP-servidor>:8006.'
  },
  {
    num: '04',
    shortTitle: 'Dominios con NPM + cloudflared',
    shortSub: 'Cloudflare Tunnel + HTTPS sin port-forward (~20 min)',
    title: 'Publicar servicios con HTTPS sin abrir puertos',
    meta: 'Fase 4 de 7 · ~20 minutos · Opcional si querés URLs públicas',
    logos: ['nginx', 'cloudflare'],
    summary:
      'Para publicar apps con URLs limpias (como app.tudominio.com) sin abrir puertos en el router, combinás Nginx Proxy Manager con Cloudflare Tunnel: el Tunnel es el servicio en Cloudflare Zero Trust, y cloudflared es el demonio local que corrés en tu propio LXC para mantener ese túnel cifrado siempre conectado.',
    actions: [
      'Creá el LXC de <a href="https://community-scripts.github.io/ProxmoxVE/scripts?id=nginxproxymanager" target="_blank" rel="noopener noreferrer"><strong>Nginx Proxy Manager (NPM)</strong></a> desde Proxmox y entrá a su panel en <code>http://&lt;IP-NPM&gt;:81</code>.',
      'En <a href="https://one.dash.cloudflare.com/" target="_blank" rel="noopener noreferrer"><strong>Cloudflare Zero Trust</strong></a> (plan gratis), creá un túnel en <code>Networks → Tunnels</code> y copiá el token de instalación.',
      'Levantá un LXC mínimo (1 vCPU / 256 MB RAM) con <a href="https://community-scripts.github.io/ProxmoxVE/scripts?id=cloudflared" target="_blank" rel="noopener noreferrer"><code>cloudflared</code></a> (el cliente/demonio que conecta tu LAN al Cloudflare Tunnel) y pegá ese token como servicio.',
      'Cada vez que quieras exponer un servicio, agregás un <strong>Public Hostname</strong> en Cloudflare apuntando a NPM (o directo a la IP:puerto del servicio).'
    ],
    codeLabel: 'Shell de Proxmox (crear LXCs de NPM y cloudflared)',
    code: `# 1. Crear LXC de Nginx Proxy Manager
bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/nginxproxymanager.sh)"

# 2. Crear LXC de cloudflared (conector local de Cloudflare Tunnel)
bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/cloudflared.sh)"

# 3. Dentro del LXC de cloudflared, instalar el servicio con tu token de Zero Trust:
# cloudflared service install <TU_TOKEN_DE_CLOUDFLARE_ZERO_TRUST>`,
    verify:
      'Listo cuando el túnel figura "Healthy" en Cloudflare Zero Trust y tu subdominio responde con candado HTTPS válido desde el celular sin Tailscale.'
  },
  {
    num: '05',
    shortTitle: 'Instalar Dokploy para tus apps',
    shortSub: 'VM dedicada + deploy con git push (~15 min)',
    title: 'Crear la VM de Dokploy para desplegar tus proyectos',
    meta: 'Fase 5 de 7 · ~15 minutos · VM Ubuntu Server',
    logos: ['dokploy', 'docker'],
    summary:
      'Para tus proyectos web (Next.js, FastAPI, Node, Postgres, Redis), creás una VM Ubuntu aparte en Proxmox e instalás Dokploy con un solo comando. Te queda tu propio Vercel/Heroku en casa.',
    actions: [
      'En Proxmox creá una <strong>VM Ubuntu Server 24.04</strong> con 4 vCPU, 4 a 6 GB de RAM y 60–100 GB de disco, con IP fija (ej. <code>192.168.100.115</code>).',
      'Entrá por SSH a esa VM y ejecutá el instalador oficial de <a href="https://docs.dokploy.com/docs/core/installation" target="_blank" rel="noopener noreferrer"><strong>Dokploy</strong></a> (instala Docker, Swarm, Traefik y el panel web solos).',
      'Abrí <code>http://<IP-VM>:3000</code>, creá tu cuenta admin y vinculá tu cuenta de GitHub en <strong>Settings → Git</strong>.',
      'Creá tu primer proyecto, elegí un repo y tocá <strong>Deploy</strong>.'
    ],
    codeLabel: 'Dentro de la VM Ubuntu de Dokploy',
    code: `# Instalar Dokploy completo en 1 comando
curl -sSL https://dokploy.com/install.sh | sh

# Verificar que el panel está respondiendo en el puerto 3000
docker ps --format "table {{.Names}}\t{{.Status}}"`,
    verify:
      'Listo cuando abrís http://<IP-VM>:3000, ves el dashboard de Dokploy y podés desplegar un contenedor o repo de prueba.'
  },
  {
    num: '06',
    shortTitle: 'Levantar Hermes Agent + IA',
    shortSub: 'Tu agente 24/7 en app móvil o Telegram (~15 min)',
    title: 'Instalar Hermes Agent, elegir proveedor y conectarlo al celular',
    meta: 'Fase 6 de 7 · ~15 minutos · LXC dedicado',
    logos: ['hermes', 'openai', 'claude', 'tailscale'],
    summary:
      'Acá armás el corazón de tus agentes de IA: un LXC limpio con Hermes Agent conectado al proveedor que elijas (ChatGPT Plus por OAuth, OpenCode, Gemini gratis, Claude por API u Ollama local) y accesible desde la app oficial de Android/iOS o Telegram opcional.',
    actions: [
      'Creá un LXC Ubuntu 24.04 (2 vCPU, 2–4 GB RAM, 20+ GB disco) con usuario dedicado <code>hermes</code> (los comandos exactos están en la <a href="./hermes.html">Guía Hermes IA</a>).',
      'Ejecutá el instalador oficial de <a href="https://github.com/NousResearch/hermes-agent" target="_blank" rel="noopener noreferrer"><strong>Hermes Agent</strong></a> y conectá tu proveedor con <code>hermes login</code> (ej. <code>openai-codex</code> con ChatGPT Plus, o <code>qwen-oauth</code> gratis) o tu API key (<a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer">Gemini</a>, <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer">OpenCode</a>, <a href="https://platform.claude.com" target="_blank" rel="noopener noreferrer">Claude</a> u <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">OpenRouter</a>).',
      'Instalá el servicio persistente con <code>hermes gateway install</code> y conectá la <strong>app oficial de Hermes (Android/iOS)</strong> vía Tailscale. Si preferís Telegram, también podés vincular un bot con <code>hermes gateway setup</code>.',
      'Escribile desde el celular para que cree tus perfiles de <strong>finanzas</strong> y <strong>proyectos</strong> y programe tus crons sin editar archivos.'
    ],
    codeLabel: 'Resumen rápido dentro del LXC de Hermes',
    code: `curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash
source ~/.bashrc
hermes setup
# Elegí tu modelo (OAuth suscripción, API key o local)
hermes model
hermes gateway install   # sumá "hermes gateway setup" si querés Telegram`,
    verify:
      'Listo cuando le mandás "hola, chequeá tu estado" desde la app de Hermes (o Telegram) en el celular y te responde en segundos.'
  },
  {
    num: '07',
    shortTitle: 'Obsidian + Backups automáticos',
    shortSub: 'Cerebro compartido y red de seguridad (~15 min)',
    title: 'Sumar cerebro digital Obsidian y backups de Proxmox',
    meta: 'Fase 7 de 7 · ~15 minutos · Cierre en producción',
    logos: ['obsidian', 'truenas'],
    summary:
      'Dos hábitos que separan un experimento de un homelab confiable: que Hermes y Obsidian lean las mismas notas Markdown, y que Proxmox saque copias automáticas de todos tus contenedores cada semana.',
    actions: [
      '<strong>Cerebro digital:</strong> creá una carpeta para tu vault Markdown (en un disco compartido NFS/SMB o sincronizada con Git/Syncthing) y montala en <code>/mnt/notes</code> dentro del LXC de Hermes.',
      '<strong>Backups de Proxmox:</strong> en <code>Datacenter → Backup → Add</code> programá un backup semanal de tus LXCs/VMs (a un disco secundario USB o sincronizado a Cloudflare R2 con <code>rclone</code>).',
      '<strong>Snapshots antes de cambiar algo:</strong> antes de una actualización grande, clic derecho en el contenedor → <strong>Take Snapshot</strong>.',
      '<strong>Respaldo de Hermes:</strong> pedile al mismo Hermes que programe un cron diario para pushear sus skills y config (sin <code>.env</code>) a un repo privado de GitHub.'
    ],
    codeLabel: 'Verificación de backup manual rápido desde Proxmox',
    code: `# Sacar un backup puntual del LXC de Hermes (120) en Proxmox
vzdump 120 --compress zstd --mode snapshot --storage local

# Listar backups disponibles
ls -lh /var/lib/vz/dump/`,
    verify:
      'Listo cuando tenés al menos un backup .tar.zst verificado en /var/lib/vz/dump/ y podés ver en Obsidian una nota creada por Hermes en /mnt/notes.'
  }
];

// ========================================================================
// DOM Wiring (modular: cada init chequea que existan sus nodos)
// ========================================================================

function initReveal() {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nodes = document.querySelectorAll('.reveal');
  if (prefersReduced || !('IntersectionObserver' in window) || !nodes.length) return;

  document.documentElement.classList.add('js-reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
  );
  nodes.forEach((node) => observer.observe(node));
}

async function initHardwarePage() {
  const inspectorTitle = document.getElementById('ins-title');
  const faultReadout = document.getElementById('fault-readout');
  if (!inspectorTitle && !faultReadout) return;

  let rack3d = null;
  let currentScenario = 'normal';

  const unitChips = document.querySelectorAll('.unit-chip');
  const inspectorSlot = document.getElementById('ins-slot');
  const inspectorStatus = document.getElementById('ins-status');
  const inspectorSummary = document.getElementById('ins-summary');
  const inspectorSpecs = document.getElementById('ins-specs');
  const inspectorListTitle = document.getElementById('ins-list-title');
  const inspectorList = document.getElementById('ins-list');
  const inspectorWhy = document.getElementById('ins-why');

  function renderInspector(id) {
    const item = HARDWARE[id];
    if (!item || !inspectorTitle) return;

    if (inspectorSlot) inspectorSlot.textContent = item.slot;
    if (inspectorStatus) inspectorStatus.textContent = item.status;
    inspectorTitle.textContent = item.title;
    if (inspectorSummary) inspectorSummary.textContent = item.summary;
    if (inspectorSpecs) {
      inspectorSpecs.innerHTML = item.specs
        .map(
          (s) =>
            `<div class="spec-cell"><span class="spec-label">${s.label}</span><span class="spec-value">${s.value}</span></div>`
        )
        .join('');
    }
    if (inspectorListTitle) inspectorListTitle.textContent = item.detailsTitle;
    if (inspectorList) inspectorList.innerHTML = item.details.map((d) => `<li>${d}</li>`).join('');
    if (inspectorWhy) {
      inspectorWhy.innerHTML = `<strong>Por qué está armado así:</strong> ${item.why}`;
    }

    unitChips.forEach((chip) => {
      chip.classList.toggle('is-selected', chip.dataset.unit === id);
    });
  }

  function focusHash() {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 68;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  }

  const params = new URLSearchParams(location.search);
  const requested = params.get('unit');
  const initialUnit = requested && HARDWARE[requested] ? requested : 'pve-cpu';

  if (inspectorTitle) {
    renderInspector(initialUnit);

    unitChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.unit;
        renderInspector(id);
        if (rack3d) rack3d.selectUnit(id, false);
      });
    });

    const camBtns = document.querySelectorAll('[data-cam]');
    camBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        camBtns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (rack3d) rack3d.setCameraPreset(btn.dataset.cam);
      });
    });
  }

  let setScenario = null;
  const faultBtns = document.querySelectorAll('.fault-btn');
  if (faultBtns.length && faultReadout) {
    const resourceTotalEl = document.getElementById('power-total');
    const segRam = document.getElementById('seg-ram');
    const segVram = document.getElementById('seg-vram');

    setScenario = (mode) => {
      currentScenario = mode;
      const data = SCENARIOS[mode] || SCENARIOS.normal;
      faultBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.fault === mode));
      faultReadout.textContent = data.text;
      if (resourceTotalEl) resourceTotalEl.textContent = data.readout;
      if (segRam) segRam.style.width = `${data.ramPct}%`;
      if (segVram) segVram.style.width = `${data.vramPct}%`;
      if (rack3d) rack3d.setFaultMode(mode);
      if (mode === 'dev' && inspectorTitle) renderInspector('g14');
      if (mode === 'ai' && inspectorTitle) renderInspector('pve-gpu');
    };

    faultBtns.forEach((btn) => {
      btn.addEventListener('click', () => setScenario(btn.dataset.fault));
    });
    const initialScenario = params.get('scenario');
    setScenario(initialScenario && SCENARIOS[initialScenario] ? initialScenario : 'normal');
  }

  window.addEventListener('homelab:search-jump', (e) => {
    const p = e.detail && e.detail.params;
    if (!p) return;
    const unit = p.get('unit');
    if (unit && HARDWARE[unit] && inspectorTitle) {
      renderInspector(unit);
      if (rack3d) rack3d.selectUnit(unit, false);
    }
    const sc = p.get('scenario');
    if (sc && SCENARIOS[sc] && setScenario) {
      setScenario(sc);
    }
  });

  // Land external anchors (#g14, #rack-red, #specs) after the inspector is populated,
  // before the heavy 3D module resolves and shifts the layout.
  focusHash();
  requestAnimationFrame(focusHash);

  const canvas = document.getElementById('rack-canvas');
  if (canvas) {
    (async () => {
      try {
        const { createRackWorkbench } = await import('./rack3d.js');
        rack3d = createRackWorkbench({
          canvas,
          fallback: document.getElementById('rack-fallback'),
          badge: document.getElementById('stage-badge'),
          onSelect: (id) => renderInspector(id)
        });
        if (initialUnit !== 'pve-cpu') rack3d.selectUnit(initialUnit, false);
        if (setScenario) setScenario(currentScenario);
        focusHash();
      } catch (_) {
        const fallback = document.getElementById('rack-fallback');
        if (fallback) fallback.classList.add('is-visible');
      }
    })();
  }
}

function initStackExplorer() {
  const stackTabs = document.querySelectorAll('.stack-tab');
  if (!stackTabs.length) return;
  const stackLayers = document.getElementById('stack-layers');
  const stackTitle = document.getElementById('stack-title');
  const stackCopy = document.getElementById('stack-copy');
  const stackOverhead = document.getElementById('stack-overhead');
  const stackBoot = document.getElementById('stack-boot');
  const stackExample = document.getElementById('stack-example');
  if (!stackLayers || !stackTitle) return;

  function renderStack(key) {
    const s = STACKS[key];
    if (!s) return;
    stackTabs.forEach((t) => {
      const active = t.dataset.stack === key;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    stackTitle.textContent = s.title;
    if (stackCopy) stackCopy.textContent = s.copy;
    if (stackOverhead) stackOverhead.textContent = s.overhead;
    if (stackBoot) stackBoot.textContent = s.boot;
    if (stackExample) stackExample.innerHTML = `<strong>En este homelab hoy:</strong> ${s.example}`;
    stackLayers.innerHTML = s.layers
      .map(
        (l) =>
          `<div class="layer-box ${l.cls}"><span>${l.name}</span><small>${l.meta}</small></div>`
      )
      .join('');
  }

  stackTabs.forEach((tab) => {
    tab.addEventListener('click', () => renderStack(tab.dataset.stack));
  });
  const stackParam = new URLSearchParams(location.search).get('stack');
  renderStack(stackParam && STACKS[stackParam] ? stackParam : 'lxc');
  window.addEventListener('homelab:search-jump', (e) => {
    const st = e.detail && e.detail.params && e.detail.params.get('stack');
    if (st && STACKS[st]) renderStack(st);
  });
}

function initTopology() {
  const topoNodes = document.querySelectorAll('.topo-node');
  if (!topoNodes.length) return;
  const flowBtns = document.querySelectorAll('.flow-btn[data-flow]');
  const flowCaption = document.getElementById('flow-caption');
  const topoLinks = document.querySelectorAll('.topo-link');
  const topoDetailTitle = document.getElementById('topo-detail-title');
  const topoDetailIp = document.getElementById('topo-detail-ip');
  const topoDetailDesc = document.getElementById('topo-detail-desc');
  const topoDetailLink = document.getElementById('topo-detail-link');

  function showTopoDetail(id) {
    const info = TOPO_NODES[id];
    if (!info) return;
    topoNodes.forEach((n) => n.classList.toggle('is-selected', n.dataset.node === id));
    if (topoDetailTitle) topoDetailTitle.textContent = info.title;
    if (topoDetailIp) topoDetailIp.textContent = info.ip;
    if (topoDetailDesc) topoDetailDesc.textContent = info.desc;
    if (topoDetailLink) {
      const EXT_ICON =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
      if (info.link) {
        topoDetailLink.href = info.link.url;
        topoDetailLink.innerHTML = `<span>${info.link.label}</span>${EXT_ICON}`;
        topoDetailLink.hidden = false;
      } else {
        topoDetailLink.hidden = true;
        topoDetailLink.removeAttribute('href');
      }
    }
  }

  function applyFlow(flowKey) {
    const flow = FLOWS[flowKey] || FLOWS.all;
    flowBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.flow === flowKey));
    if (flowCaption) flowCaption.textContent = flow.caption;
    topoNodes.forEach((n) => {
      if (!flow.nodes) {
        n.classList.remove('is-dimmed');
      } else {
        n.classList.toggle('is-dimmed', !flow.nodes.includes(n.dataset.node));
      }
    });
    topoLinks.forEach((l) => {
      if (!flow.links) {
        l.classList.remove('is-dimmed', 'is-highlighted', 'is-animated');
      } else {
        const hit = flow.links.includes(l.id);
        l.classList.toggle('is-dimmed', !hit);
        l.classList.toggle('is-highlighted', hit);
        l.classList.toggle('is-animated', hit);
      }
    });
  }

  flowBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyFlow(btn.dataset.flow));
  });
  topoNodes.forEach((node) => {
    node.addEventListener('click', () => showTopoDetail(node.dataset.node));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showTopoDetail(node.dataset.node);
      }
    });
  });

  const topoParams = new URLSearchParams(location.search);
  const flowParam = topoParams.get('flow');
  const nodeParam = topoParams.get('node');
  applyFlow(flowParam && FLOWS[flowParam] ? flowParam : 'all');
  showTopoDetail(nodeParam && TOPO_NODES[nodeParam] ? nodeParam : 'hermes');
  window.addEventListener('homelab:search-jump', (e) => {
    const p = e.detail && e.detail.params;
    if (!p) return;
    const fl = p.get('flow');
    const nd = p.get('node');
    if (fl && FLOWS[fl]) applyFlow(fl);
    if (nd && TOPO_NODES[nd]) showTopoDetail(nd);
  });
}

function initWorkflowGraph() {
  const wfNodes = document.querySelectorAll('.wf-node');
  if (!wfNodes.length) return;
  const wfTabs = document.querySelectorAll('.flow-btn[data-wf]');
  const wfEdges = document.querySelectorAll('.wf-edge');
  const wfBanner = document.getElementById('wf-banner');
  const wfBannerBadge = document.getElementById('wf-banner-badge');
  const wfBannerText = document.getElementById('wf-banner-text');
  const wfTrace = document.getElementById('wf-trace');
  const wfDetailTitle = document.getElementById('wf-detail-title');
  const wfDetailTag = document.getElementById('wf-detail-tag');
  const wfDetailDesc = document.getElementById('wf-detail-desc');

  let activeNode = 't3worktree';

  function selectNode(id) {
    const info = WORKFLOW_NODES[id];
    if (!info) return;
    activeNode = id;
    wfNodes.forEach((n) => n.classList.toggle('is-selected', n.dataset.wfNode === id));
    if (wfTrace) {
      wfTrace.querySelectorAll('.wf-trace-step').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.wfStepNode === id);
      });
    }
    if (wfDetailTitle) wfDetailTitle.textContent = info.title;
    if (wfDetailTag) wfDetailTag.textContent = info.tag;
    if (wfDetailDesc) wfDetailDesc.textContent = info.desc;
  }

  function applyScenario(key) {
    const sc = WORKFLOW_SCENARIOS[key] || WORKFLOW_SCENARIOS.all;
    wfTabs.forEach((b) => b.classList.toggle('is-active', b.dataset.wf === key));
    if (wfBanner) wfBanner.dataset.tone = sc.tone;
    if (wfBannerBadge) wfBannerBadge.textContent = sc.badge;
    if (wfBannerText) wfBannerText.textContent = sc.text;

    wfNodes.forEach((n) => {
      if (!sc.nodes) {
        n.classList.remove('is-dimmed');
      } else {
        n.classList.toggle('is-dimmed', !sc.nodes.includes(n.dataset.wfNode));
      }
    });

    wfEdges.forEach((e) => {
      if (!sc.edges) {
        e.classList.remove('is-dimmed', 'is-highlighted', 'is-animated');
      } else {
        const hit = sc.edges.includes(e.id);
        e.classList.toggle('is-dimmed', !hit);
        e.classList.toggle('is-highlighted', hit);
        e.classList.toggle('is-animated', hit);
      }
    });

    if (wfTrace) {
      if (sc.steps && sc.steps.length) {
        wfTrace.innerHTML = sc.steps
          .map(
            (st, i) =>
              `${i > 0 ? '<span class="wf-trace-sep" aria-hidden="true">→</span>' : ''}<button type="button" class="wf-trace-step" data-wf-step-node="${st.node}"><span class="wf-trace-num">0${i + 1}</span><strong>${st.label}</strong></button>`
          )
          .join('');
        wfTrace.querySelectorAll('.wf-trace-step').forEach((btn) => {
          btn.addEventListener('click', () => selectNode(btn.dataset.wfStepNode));
        });
      } else {
        wfTrace.innerHTML = `<div class="wf-legend" aria-label="Leyenda de recorridos">
          <span class="wf-legend-item"><i class="wf-legend-swatch" style="background:var(--accent-compute)"></i>Grok Bot · orquestación y seguridad</span>
          <span class="wf-legend-item"><i class="wf-legend-swatch" style="background:var(--accent-signal)"></i>T3 Code móvil · fix directo</span>
          <span class="wf-legend-item"><i class="wf-legend-swatch" style="background:var(--accent-net)"></i>Hermes · homelab y Jellyfin</span>
          <span class="wf-legend-item"><i class="wf-legend-swatch" style="background:var(--ok)"></i>Merge con tu OK y deploy</span>
        </div>`;
      }
    }

    selectNode(sc.defaultNode || activeNode);
  }

  wfTabs.forEach((btn) => {
    btn.addEventListener('click', () => applyScenario(btn.dataset.wf));
  });

  wfNodes.forEach((node) => {
    node.addEventListener('click', () => selectNode(node.dataset.wfNode));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectNode(node.dataset.wfNode);
      }
    });
  });

  const wfParams = new URLSearchParams(location.search);
  const wfParam = wfParams.get('ejemplo');
  const wfNodeParam = wfParams.get('wfnode');
  applyScenario(wfParam && WORKFLOW_SCENARIOS[wfParam] ? wfParam : 'all');
  if (wfNodeParam && WORKFLOW_NODES[wfNodeParam]) selectNode(wfNodeParam);
  window.addEventListener('homelab:search-jump', (e) => {
    const p = e.detail && e.detail.params;
    if (!p) return;
    const ej = p.get('ejemplo');
    const nd = p.get('wfnode');
    if (ej && WORKFLOW_SCENARIOS[ej]) applyScenario(ej);
    if (nd && WORKFLOW_NODES[nd]) selectNode(nd);
  });
}

function initInventory() {
  const invTbody = document.getElementById('inv-tbody');
  if (!invTbody) return;
  const invFilterBtns = document.querySelectorAll('[data-inv]');
  const invSearch = document.getElementById('inv-search');
  const params = new URLSearchParams(location.search);
  const requested = params.get('inv');
  let invFilter = requested && ['all', 'vm', 'lxc', 'ai', 'media'].includes(requested) ? requested : 'all';

  invFilterBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.inv === invFilter));

  function renderInventory() {
    const q = (invSearch?.value || '').trim().toLowerCase();
    const rows = SERVICES.filter((s) => {
      if (invFilter === 'vm' && s.kind !== 'VM') return false;
      if (invFilter === 'lxc' && s.kind !== 'LXC') return false;
      if (invFilter === 'ai' && !['120', '111', '121', '102'].includes(s.id)) return false;
      if (invFilter === 'media' && !['100', '102', '108', '106'].includes(s.id)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.ip.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.spec.toLowerCase().includes(q) ||
        s.id.includes(q)
      );
    });

    if (rows.length === 0) {
      invTbody.innerHTML =
        '<tr><td colspan="6" style="color:var(--ink-muted)">No hay servicios que coincidan con ese filtro.</td></tr>';
      return;
    }

    const EXT_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

    invTbody.innerHTML = rows
      .map((s) => {
        const pillClass =
          s.state === 'stopped' ? 'kind-node2' : s.kind === 'VM' ? 'kind-vm' : 'kind-lxc';
        const stateSuffix = s.state === 'stopped' ? ' · off' : '';
        const fullbleed = s.logo === 'hermes' ? ' is-fullbleed' : '';
        const serviceLogo = `<span class="service-logo${fullbleed}"><img src="./assets/logos/${s.logo}.svg" alt="" width="18" height="18" loading="lazy"></span>`;
        const appLinks = (s.links || []).length
          ? `<div class="app-links">${s.links
              .map((l) => {
                const linkLogo = l.logo
                  ? `<img src="./assets/logos/${l.logo}.svg" alt="" width="13" height="13" loading="lazy">`
                  : '';
                return `<a class="app-link" href="${l.url}" target="_blank" rel="noopener noreferrer">${linkLogo}<span>${l.label}</span>${EXT_SVG}</a>`;
              })
              .join('')}</div>`
          : '<span class="app-link-empty">Sin UI web</span>';
        return `<tr>
          <td class="mono"><div class="service-cell">${serviceLogo}<strong>${s.name}</strong></div></td>
          <td><span class="kind-pill ${pillClass}">${s.kind} ${s.id}${stateSuffix}</span></td>
          <td class="mono">${s.spec}</td>
          <td class="mono">${s.ip}</td>
          <td>${s.role}</td>
          <td>${appLinks}</td>
        </tr>`;
      })
      .join('');
  }

  invFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      invFilter = btn.dataset.inv;
      invFilterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderInventory();
    });
  });
  invSearch?.addEventListener('input', renderInventory);
  const svcParam = params.get('svc');
  if (svcParam && invSearch) {
    invFilter = 'all';
    invFilterBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.inv === 'all'));
    invSearch.value = svcParam;
  }
  renderInventory();
  window.addEventListener('homelab:search-jump', (e) => {
    const p = e.detail && e.detail.params;
    if (!p) return;
    const svc = p.get('svc');
    if (svc && invSearch) {
      invFilter = 'all';
      invFilterBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.inv === 'all'));
      invSearch.value = svc;
      renderInventory();
    }
  });
}

function initHermesGuide() {
  const stepNav = document.getElementById('hermes-step-nav');
  if (!stepNav) return;
  const stepTitle = document.getElementById('step-title');
  const stepMeta = document.getElementById('step-meta');
  const stepDesc = document.getElementById('step-desc');
  const stepCodeLabel = document.getElementById('step-code-label');
  const stepCode = document.getElementById('step-code');
  const stepNote = document.getElementById('step-note');
  const stepLogos = document.getElementById('step-logos');
  const stepPrev = document.getElementById('step-prev');
  const stepNext = document.getElementById('step-next');
  const copyStepBtn = document.getElementById('copy-step-btn');
  if (!stepTitle || !stepCode) return;

  let currentStep = 0;
  stepNav.innerHTML = HERMES_STEPS.map(
    (st, idx) => `<button type="button" role="tab" aria-selected="false" class="step-item" data-step="${idx}">
      <span class="step-index">${st.num}</span>
      <span><strong>${st.shortTitle}</strong><small>${st.shortSub}</small></span>
    </button>`
  ).join('');
  const stepButtons = stepNav.querySelectorAll('.step-item');

  function renderStep(idx) {
    currentStep = Math.max(0, Math.min(HERMES_STEPS.length - 1, idx));
    const st = HERMES_STEPS[currentStep];
    stepButtons.forEach((b, i) => {
      b.classList.toggle('is-active', i === currentStep);
      b.setAttribute('aria-selected', String(i === currentStep));
    });
    stepTitle.textContent = st.title;
    if (stepMeta) stepMeta.textContent = st.meta;
    if (stepDesc) stepDesc.textContent = st.desc;
    if (stepCodeLabel) stepCodeLabel.textContent = st.codeLabel;
    stepCode.textContent = st.code;
    if (stepNote) stepNote.innerHTML = `<strong>Dato práctico:</strong> ${st.note}`;
    if (stepLogos) {
      stepLogos.innerHTML = (st.logos || [])
        .map((name) => {
          const fb = name === 'hermes' ? ' is-fullbleed' : '';
          return `<span class="step-logo${fb}"><img src="./assets/logos/${name}.svg" alt="" width="20" height="20"></span>`;
        })
        .join('');
    }
    if (stepPrev) stepPrev.disabled = currentStep === 0;
    if (stepNext) stepNext.disabled = currentStep === HERMES_STEPS.length - 1;
    if (copyStepBtn) copyStepBtn.textContent = 'Copiar comandos';
  }

  stepButtons.forEach((btn) => {
    btn.addEventListener('click', () => renderStep(Number(btn.dataset.step)));
  });
  stepPrev?.addEventListener('click', () => renderStep(currentStep - 1));
  stepNext?.addEventListener('click', () => renderStep(currentStep + 1));
  copyStepBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(HERMES_STEPS[currentStep].code);
      copyStepBtn.textContent = 'Copiado';
      setTimeout(() => {
        copyStepBtn.textContent = 'Copiar comandos';
      }, 1800);
    } catch (_) {
      copyStepBtn.textContent = 'Seleccioná y copiá';
    }
  });
  const stepParam = new URLSearchParams(location.search).get('step');
  const initialStep = stepParam !== null && !Number.isNaN(Number(stepParam)) ? Number(stepParam) : 0;
  renderStep(initialStep);
  window.addEventListener('homelab:search-jump', (e) => {
    const st = e.detail && e.detail.params && e.detail.params.get('step');
    if (st !== null && !Number.isNaN(Number(st))) renderStep(Number(st));
  });
}

function initCopyPrompts() {
  document.querySelectorAll('.copy-prompt-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        btn.textContent = 'Copiado';
        setTimeout(() => {
          btn.textContent = 'Copiar';
        }, 1800);
      } catch (_) {
        btn.textContent = 'Seleccioná y copiá';
      }
    });
  });
}

// ---------- 7b. Showcase "Cómo usamos Hermes" (hermes.html) ----------
const HERMES_DEMOS = {
  visuals: {
    channel: 'App Hermes / Telegram · perfil @finanzas',
    prompt: 'Mostrame un gráfico de mis gastos del mes por categoría y un diagrama de cómo se respalda el homelab.',
    reply:
      'Consulté <code>~/finanzas/gastos.db</code> y armé las dos imágenes: total del mes <strong>$282.400</strong> (Comida 50,6%). Te dejo el gráfico de barras y el flujo de backup hacia Cloudflare R2.',
    footnote: 'Hermes ejecuta Python (matplotlib/Pillow) o renderiza Mermaid/SVG dentro del LXC y te manda el PNG/SVG directo al chat.'
  },
  skills: {
    channel: 'App Hermes / Telegram · perfil @homelab',
    prompt: 'Creá un skill para que cuando te pida una película la busques en Radarr y la mandes a descargar a Jellyfin.',
    reply:
      'Listo: creé <code>~/.hermes/skills/radarr-jellyfin/</code> con <code>SKILL.md</code> y <code>enqueue.py</code>, probé conexión contra Radarr (.110) y quedó guardado. La próxima vez alcanza con decir “agregá tal película a Jellyfin”.',
    footnote: 'Cada skill es una carpeta de texto y scripts que Hermes escribe, versiona y reutiliza en futuras conversaciones.'
  },
  telegram: {
    channel: 'Telegram · @proyectos + subagentes paralelos',
    prompt: '@proyectos revisá los 3 repos en paralelo: tests, dependencias desactualizadas y PRs abiertos, y mandame el resumen acá.',
    reply:
      'Lancé <strong>3 subagentes en paralelo</strong> sin bloquear el chat: <code>mi-api</code> (42/42 tests OK, 1 PR abierto), <code>homelab-rack</code> (limpio) y <code>gastos-app</code> (2 paquetes menores pendientes). Ninguno tocó <code>master</code>.',
    footnote: 'Cada perfil tiene su propio SOUL.md, memoria y bot/tema de Telegram para no mezclar finanzas, proyectos y homelab.'
  },
  homelab: {
    channel: 'App Hermes / Cron 08:00 · CT 120',
    prompt: 'Agregá Dune: Part Two a Jellyfin y pasame cómo están los discos del servidor.',
    reply:
      '<strong>Dune: Part Two</strong> ya quedó encolada en Radarr → qBittorrent (destino NFS TrueNAS). En <code>pve</code>: <code>rpool</code> al 32% y <code>ssd480</code> al 80% — conviene revisar imágenes viejas de Docker esta semana.',
    footnote: 'Los crons nativos corren 24/7 en el LXC y combinan consultas a tus servicios locales con notas en Obsidian (/mnt/notes).'
  }
};

function initHermesShowcase() {
  const demoTabs = document.querySelectorAll('[data-hdemo]');
  if (!demoTabs.length) return;
  const channelEl = document.getElementById('hdemo-channel');
  const promptEl = document.getElementById('hdemo-prompt');
  const replyEl = document.getElementById('hdemo-reply');
  const noteEl = document.getElementById('hdemo-footnote');
  const panes = document.querySelectorAll('[data-hdemo-pane]');

  function renderDemo(key) {
    const d = HERMES_DEMOS[key] || HERMES_DEMOS.visuals;
    demoTabs.forEach((btn) => {
      const active = btn.dataset.hdemo === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    panes.forEach((p) => {
      p.hidden = p.dataset.hdemoPane !== key;
    });
    if (channelEl) channelEl.textContent = d.channel;
    if (promptEl) promptEl.textContent = d.prompt;
    if (replyEl) replyEl.innerHTML = d.reply;
    if (noteEl) noteEl.textContent = d.footnote;
  }

  demoTabs.forEach((btn) => {
    btn.addEventListener('click', () => renderDemo(btn.dataset.hdemo));
  });
  const demoParam = new URLSearchParams(location.search).get('demo');
  renderDemo(demoParam && HERMES_DEMOS[demoParam] ? demoParam : 'visuals');
  window.addEventListener('homelab:search-jump', (e) => {
    const dm = e.detail && e.detail.params && e.detail.params.get('demo');
    if (dm && HERMES_DEMOS[dm]) renderDemo(dm);
  });
}

function initHermesProfiles() {
  const profileBtns = document.querySelectorAll('[data-profile]');
  if (!profileBtns.length) return;
  const profTree = document.getElementById('prof-tree');
  const profConfig = document.getElementById('prof-config');
  const profUserMsg = document.getElementById('prof-user-msg');
  const profBotMsg = document.getElementById('prof-bot-msg');
  const profChatMeta = document.getElementById('prof-chat-meta');
  if (!profTree || !profConfig) return;

  function renderProfile(key) {
    const p = PROFILES[key];
    if (!p) return;
    profileBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.profile === key));
    profTree.textContent = p.tree;
    profConfig.textContent = p.config;
    if (profChatMeta) profChatMeta.textContent = `App Hermes / Telegram · Gateway activo · perfil @${key}`;
    if (profUserMsg) profUserMsg.textContent = p.userMsg;
    if (profBotMsg) profBotMsg.innerHTML = p.botMsg;
  }
  profileBtns.forEach((btn) => {
    btn.addEventListener('click', () => renderProfile(btn.dataset.profile));
  });
  const perfilParam = new URLSearchParams(location.search).get('perfil');
  renderProfile(perfilParam && PROFILES[perfilParam] ? perfilParam : 'finanzas');
  window.addEventListener('homelab:search-jump', (e) => {
    const pf = e.detail && e.detail.params && e.detail.params.get('perfil');
    if (pf && PROFILES[pf]) renderProfile(pf);
  });
}

function initDiyGuide() {
  const diyNav = document.getElementById('diy-nav');
  if (!diyNav) return;
  const diyLogos = document.getElementById('diy-logos');
  const diyTitle = document.getElementById('diy-title');
  const diyMeta = document.getElementById('diy-meta');
  const diySummary = document.getElementById('diy-summary');
  const diyActions = document.getElementById('diy-actions');
  const diyCodeLabel = document.getElementById('diy-code-label');
  const diyCode = document.getElementById('diy-code');
  const diyVerify = document.getElementById('diy-verify');
  const diyToggleDone = document.getElementById('diy-toggle-done');
  const diyPrev = document.getElementById('diy-prev');
  const diyNext = document.getElementById('diy-next');
  const diyCopyBtn = document.getElementById('diy-copy-btn');
  const diyCopyAgentSteps = document.getElementById('diy-copy-agent-steps');
  const diyProgressLabel = document.getElementById('diy-progress-label');
  const diyProgressFill = document.getElementById('diy-progress-fill');
  if (!diyTitle || !diyCode) return;

  const STORAGE_KEY = 'homelab-diy-completed-v1';
  let completed = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) completed = new Set(saved);
  } catch (_) {}

  let activePhase = 0;
  function saveCompleted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...completed]));
    } catch (_) {}
  }
  function updateProgress() {
    const doneCount = completed.size;
    const total = DIY_PHASES.length;
    if (diyProgressLabel) diyProgressLabel.textContent = `${doneCount} / ${total} pasos completados`;
    if (diyProgressFill) diyProgressFill.style.width = `${Math.round((doneCount / total) * 100)}%`;
  }

  diyNav.innerHTML = DIY_PHASES.map(
    (ph, idx) => `<button type="button" role="tab" aria-selected="false" class="diy-nav-item${ph.isSecret ? ' is-secret' : ''}" data-diy="${idx}">
      <span class="step-index">${ph.num}</span>
      <span><strong>${ph.shortTitle}</strong><small>${ph.shortSub}</small></span>
      <span class="diy-done-dot" aria-hidden="true">✓</span>
    </button>`
  ).join('');
  const diyButtons = diyNav.querySelectorAll('.diy-nav-item');

  function renderDiy(idx) {
    activePhase = Math.max(0, Math.min(DIY_PHASES.length - 1, idx));
    const ph = DIY_PHASES[activePhase];
    const isDone = completed.has(ph.num);
    diyButtons.forEach((b, i) => {
      const p = DIY_PHASES[i];
      b.classList.toggle('is-active', i === activePhase);
      b.setAttribute('aria-selected', String(i === activePhase));
      b.classList.toggle('is-done', completed.has(p.num));
    });
    if (diyLogos) {
      diyLogos.innerHTML = (ph.logos || [])
        .map((name) => {
          const fb = name === 'hermes' ? ' is-fullbleed' : '';
          return `<span class="step-logo${fb}"><img src="./assets/logos/${name}.svg" alt="" width="20" height="20"></span>`;
        })
        .join('');
    }
    diyTitle.textContent = ph.title;
    if (diyMeta) diyMeta.textContent = ph.meta;
    if (diySummary) diySummary.textContent = ph.summary;
    if (diyActions) diyActions.innerHTML = ph.actions.map((a) => `<li>${a}</li>`).join('');
    if (diyCodeLabel) diyCodeLabel.textContent = ph.codeLabel;
    diyCode.textContent = ph.code;
    if (diyVerify) diyVerify.innerHTML = `<strong>Cómo confirmar que quedó bien:</strong> ${ph.verify}`;
    if (diyToggleDone) {
      diyToggleDone.classList.toggle('is-done', isDone);
      diyToggleDone.textContent = isDone ? 'Completado ✓' : 'Marcar completado';
    }
    if (diyPrev) diyPrev.disabled = activePhase === 0;
    if (diyNext) diyNext.disabled = activePhase === DIY_PHASES.length - 1;
    if (diyCopyBtn) diyCopyBtn.textContent = ph.copyLabel || 'Copiar comandos';
    updateProgress();
  }

  diyButtons.forEach((btn) => {
    btn.addEventListener('click', () => renderDiy(Number(btn.dataset.diy)));
  });
  diyToggleDone?.addEventListener('click', () => {
    const key = DIY_PHASES[activePhase].num;
    if (completed.has(key)) completed.delete(key);
    else completed.add(key);
    saveCompleted();
    renderDiy(activePhase);
  });
  diyPrev?.addEventListener('click', () => renderDiy(activePhase - 1));
  diyNext?.addEventListener('click', () => renderDiy(activePhase + 1));
  diyCopyBtn?.addEventListener('click', async () => {
    const defaultLabel = DIY_PHASES[activePhase].copyLabel || 'Copiar comandos';
    try {
      await navigator.clipboard.writeText(DIY_PHASES[activePhase].code);
      diyCopyBtn.textContent = 'Copiado';
      setTimeout(() => {
        diyCopyBtn.textContent = defaultLabel;
      }, 1800);
    } catch (_) {
      diyCopyBtn.textContent = 'Seleccioná y copiá';
    }
  });
  diyCopyAgentSteps?.addEventListener('click', async () => {
    const original = diyCopyAgentSteps.textContent;
    try {
      await navigator.clipboard.writeText(AGENT_DIY_PROMPT);
      diyCopyAgentSteps.textContent = 'Pasos copiados ✓';
      setTimeout(() => {
        diyCopyAgentSteps.textContent = original;
      }, 1800);
    } catch (_) {
      diyCopyAgentSteps.textContent = 'Abrí Paso súper secreto';
    }
  });
  const faseParam = new URLSearchParams(location.search).get('fase');
  const initialFase = faseParam !== null && !Number.isNaN(Number(faseParam)) ? Number(faseParam) : 0;
  renderDiy(initialFase);
  window.addEventListener('homelab:search-jump', (e) => {
    const fa = e.detail && e.detail.params && e.detail.params.get('fase');
    if (fa !== null && !Number.isNaN(Number(fa))) renderDiy(Number(fa));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  mountLayout();
  initSearch({
    HARDWARE,
    SCENARIOS,
    STACKS,
    TOPO_NODES,
    FLOWS,
    WORKFLOW_NODES,
    WORKFLOW_SCENARIOS,
    SERVICES,
    HERMES_STEPS,
    HERMES_DEMOS,
    PROFILES,
    DIY_PHASES
  });
  initReveal();
  initHardwarePage();
  initStackExplorer();
  initTopology();
  initWorkflowGraph();
  initInventory();
  initHermesGuide();
  initHermesShowcase();
  initCopyPrompts();
  initHermesProfiles();
  initDiyGuide();
});
