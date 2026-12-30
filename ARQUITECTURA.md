# Homelab — Arquitectura objetivo (2 nodos + router)

> Estado: plan aprobado (ago 2026) · Fase 1 en curso (RAM ya optimizada)
> Diagramas: `arquitectura-rack.html` (físico) · `arquitectura-red-servicios.html` (lógico)

## Resumen

| Capa | Equipo | Rol | IP |
|---|---|---|---|
| WAN | ONT/módem ISP en **bridge** | conversor de fibra | — |
| Router | **MikroTik RB760iGS (Hex S)** · RouterOS v7 | gateway, DHCP, firewall, VLANs, WireGuard | 192.168.100.1 |
| WiFi | **TP-Link Omada EAP610** (AX1800) | AP WiFi 6 (inyector PoE) | — |
| Nodo 1 | i5-7400 · 4C/4T · **32GB DDR4** (tope físico) | cómputo pesado (VMs + LXCs, storage) | 192.168.100.100 |
| Nodo 2 | Athlon 3000G · 2C/4T · **8GB DDR4** | red crítica (DNS, monitoreo, túnel) | 192.168.100.121 |
| UPS | 700-1000VA (~400W) | ~40 min autonomía, apagado ordenado | — |

LAN: `192.168.100.0/24` · WAN: fibra 500/500 simétrica · DHCP clientes `.130-.199`

## Nodo 1 — CÓMPUTO (i5-7400, 32GB)

| VM | IP | Recursos | Carga |
|---|---|---|---|
| truenas | .101 | 2c/4GB | Storage NFS (mirror 2×1TB): media, immich, ollama, torrents |
| arr | .110 | 2c/4GB | *arr stack (sonarr, radarr, prowlarr, bazarr, qbit) |
| dokploy | .115 | 4c/6GB | smartservices, presupuestito, camaras, club-house |

LXCs (11): jellyfin .102 · npm .103 · tailscale .104 · docmost .105 · crafty .106 · immich .108 · ollama .111 · pgmirror .112 · hermes .120

Hardware: SSD 240GB ZFS (sistema + LXCs) · SSD 480GB ext4 (dokploy + ollama) · TrueNAS VM con 2×1TB passthrough (mirror, 86% lleno — planificar reemplazo).

## Nodo 2 — RED (Athlon 3000G, 8GB)

| LXC | IP | Rol | Nota |
|---|---|---|---|
| adguard | .116 | DNS blocker | upstream DoT 1.1.1.1/8.8.8.8 |
| uptimekuma | .107 | Monitoreo | alerta si cae Nodo 1 |
| glance | .113 | Dashboard | dash.aaronmoya.com.ar |
| cloudflared | .109 | Túnel CF | hacia NPM .103 |
| speedtest | .114 | WAN test | medición 6h |
| crafty | .106 | **opcional** | solo si se mueven los Minecraft |

Carga: ~4GB límites / ~0.9GB uso real. Hardware: mother A520M + SSD 256 NVMe + PicoPSU (~$110).

## Red / DNS

```
Internet → ONT (bridge) → MikroTik .1 ──→ EAP610 (WiFi)
                                 ├──→ Nodo 1 .100
                                 └──→ Nodo 2 .121
```

- DHCP entrega DNS = `.1` (MikroTik) → forward a AdGuard `.116` (bloqueo activo) → fallback 1.1.1.1 si AdGuard cae.
- Rewrites `*.aaronmoya.com.ar → .103` (NPM) — se mantienen.
- IPv6: el Nodo 1 conserva ULA `fd00:dead:beef::1/64` + NAT66 (CloudflareWARP) para sus LXCs; no lo toca el MikroTik.

## Resiliencia

| Cae | Qué pasa |
|---|---|
| Nodo 1 | DNS, WiFi, monitoreo y túnel siguen (Nodo 2) |
| Nodo 2 | DNS degrada a 1.1.1.1; el cómputo sigue |
| MikroTik | sin internet (punto único inevitable; UPS lo cubre) |
| Luz | UPS ~40 min → apagado ordenado |

## Migración (3 fases)

1. **Fase 1 — ordenar (sin tocar red):** rack 10U, bandeja, switch, UPS. RAM ya optimizada (dokploy 12→6GB; host pasó de 4.2→9.2GB disponibles).
2. **Fase 2 — preparar en paralelo:** Nodo 2 montado (Proxmox + 5 LXCs movidos con `vzdump`/`pct restore`, IPs intactas). MikroTik + EAP configurados en banco.
3. **Fase 3 — el corte (30 min, en persona):** módem a bridge → MikroTik a WAN → verificar servicios → firewall ON → WireGuard.

Regla clave: **las IPs de los LXCs movidos no cambian** (.107 .109 .113 .114 .116) — ni clientes ni NPM se enteran.

## Backups

Ya activos: restic/R2 (arr, dok, pve), TrueNAS Cloud Sync → R2, pgmirror. Agregar: vzdump del Nodo 2 → R2 (configs chicas de red).

## Presupuesto (USD)

| Ítem | Precio |
|---|---|
| MikroTik RB760iGS | ~110 |
| TP-Link EAP610 | ~90 |
| Rack 10U + bandeja + pasacables | ~140 |
| UPS 700-1000VA | ~100 |
| Nodo 2 (A520M + NVMe 256 + PicoPSU) | ~110 |
| **Total** | **~550** |

## Pendientes de decisión

- ISP/modelo de módem (define bridge directo vs PPPoE vs llamada al ISP).
- Ubicación del rack (distancia al ONT).
- Reemplazo de discos 2×1TB (mirror al 86%, discos viejos 5400rpm) — prioridad media.
- Servidor principal con más RAM (el H110M no pasa de 32GB) — cuando el cómputo apriete.
