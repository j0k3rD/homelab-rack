# RustDesk Server self-hosted (homelab)

- Host: dok (192.168.100.115), Docker, `docker compose` en `/opt/rustdesk`
- Contenedores: `hbbs` (rendezvous) + `hbbr` (relay), `network_mode: host`
- Puertos: 21115/TCP, 21116/TCP+UDP (hbbs), 21117/TCP (relay hbbr), 21118/21119 (web)
- Servicio: `cd /opt/rustdesk && docker compose up -d` (restart: unless-stopped)
- Logs: `docker logs hbbs` / `docker logs hbbr`

## Config de clientes (ID/Relay Server en RustDesk)

- ID Server: `100.67.109.69` (tailnet IP de dok; LAN: 192.168.100.115)
- Relay Server: `100.67.109.69`
- Key: `fAf8dnarIRS2kdtLfQO6gJQ28FGcb5Bvd4PY33xvqKw=`

Claves en `/opt/rustdesk/data/` (id_ed25519, id_ed25519.pub).

## Estado (sep 2026)

- Server OK: reachable por LAN (192.168.100.115:21116/21117) y tailnet (100.67.109.69).
- MacBook: quedó apuntando al server público (`rs-ny.rustdesk.com:21116`) — pendiente switch.
- PC desktop (100.78.184.8 / LAN 192.168.100.2): cliente apunta al server público — pendiente switch por bootstrap (login público o SSH).