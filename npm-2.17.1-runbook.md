# NPM (LXC 103) — Runbook update 2.14.0 → 2.17.1

Fecha: 2026-11-20 · Dominio: `nginx.aaronmoya.com.ar` · NPM 2.17.1 publicado 2026-11-19

## Contexto verificado (2026-11-20)

- CT 103 `nginxproxymanager` (192.168.100.103), **instalación NATIVA, sin Docker**:
  - Código: `/opt/nginxproxymanager` (`.version` = 2.14.0)
  - Backend en ejecución: `/app` · `npm.service`
  - Proxy: `/usr/local/openresty` (binario compilado), `openresty.service`, `/etc/nginx` → symlink a `/usr/local/openresty/nginx/`
  - Datos: `/data` (`database.sqlite`, `nginx/`, `logs/`, `keys.json`, `custom_ssl/`), certs en `/etc/letsencrypt/live/npm-*` y `/data/custom_ssl`
  - Web admin: puerto **81**; proxy host id 3 → `192.168.100.103:81` con cert wildcard `npm-2`
- Estado HTTPS de `nginx.aaronmoya.com.ar`: correcto (301 http→https, 200 en `/nginx/proxy`, LE wildcard 17-nov-2026 → 15-feb-2027, cadena OK).
- Rootfs en ZFS: `/rpool/data/subvol-103-disk-0` (legible desde pve como `lxcadmin`, **no escribible**).
- `sudo` en pve para `lxcadmin`: sólo `pct list|status|config` y `lxc-jump 104|120`. **Para tocar 103 hace falta root.**

## Baseline ANTES del update (guardar para comparar)

| código | dominio |
|---|---|
| 200 | camaras, dash, docs, dokploy, immich, nginx, ollama, pve, qbit, smartservices |
| 301/302 | adguard, crafty, finanzas(301→/gastos), hermes, jelly, kuma, radarr, sonarr, truenas |
| **502** | **homarr, pgadmin, presupuestito, supa-clubamuppetrol, testapp** |

Los 5 en 502 ya estaban caídos antes del update (no son regresión).

Certs por dominio: 18 usan `npm-2` (wildcard, vence 15-feb-2027); 6 usan cert de `aaronmoya.com.ar` (camaras, docs, dokploy, jelly, presupuestito, smartservices) que **vence 30-dic-2026** → renovar antes.

## Riesgos reales de este update

1. El script oficial **para `openresty` y `npm` antes de compilar** → **todo el homelab queda sin proxy** durante `yarn install` + `yarn build` (3-10 min en 2 cores). Si el build falla, todo sigue caído hasta rollback.
2. Reemplaza `/app` completo, `/etc/nginx/*` (config de openresty) y puede **recompilar OpenResty** si cambia `OPENRESTY_VERSION` (1.29.2.5 actual). Cualquier ajuste manual en `nginx.conf` se pierde.
3. Fuerza Node 22 (purga node si no es 22) y actualiza Certbot por pip → los **plugins DNS de certbot pueden romperse** (aviso oficial en la release 2.16.0).
4. Migraciones de SQLite se aplican solas al arrancar (knex) → **backup obligatorio de `/data/database.sqlite`**.

## Procedimiento

### 1. Snapshot + backup (en pve, como root)

```bash
pct snapshot 103 pre-npm-2171
mkdir -p /root/backups/npm-2026-11-20
pct exec 103 -- tar -czf /tmp/npm-data-$(date +%F).tar.gz -C /data database.sqlite keys.json nginx custom_ssl
pct pull 103 /tmp/npm-data-$(date +%F).tar.gz /root/backups/npm-2026-11-20/npm-data.tar.gz
pct exec 103 -- cp /data/database.sqlite /data/database.sqlite.bak-2026-11-20
```

### 2. Update (dentro del CT: `pct enter 103`)

```bash
update        # /usr/bin/update → script community-scripts (nginxproxymanager.sh), ruta soportada
```

Equivalente manual si preferís control total:

```bash
systemctl stop openresty npm
cd /opt/nginxproxymanager
git fetch --tags --depth=1
git checkout v2.17.1
sed -i "0,/\"version\": \"[^\"]*\"/s|\"version\": \"[^\"]*\"|\"version\": \"2.17.1\"|" backend/package.json frontend/package.json
cp -r backend/* /app
cd frontend && yarn install --network-timeout 600000 && yarn locale-compile && yarn build
cp -r dist/* /app/frontend && cd /app && yarn install --network-timeout 600000
systemctl start npm && systemctl start openresty
nginx -t && systemctl reload openresty
```

### 3. Verificar (desde cualquier host de la LAN)

```bash
for d in adguard camaras crafty dash docs dokploy finanzas hermes homarr immich jelly kuma nginx ollama pgadmin presupuestito pve qbit radarr smartservices sonarr supa-clubamuppetrol testapp truenas; do
  printf '%-28s %s\n' "$d" "$(curl -sS -o /dev/null -m 12 -w '%{http_code}' https://$d.aaronmoya.com.ar/)"
done
```

Esperado: mismo baseline (los 502 siguen 502). Además:
`https://nginx.aaronmoya.com.ar/api/` debe devolver `{"status":"OK","setup":true,"version":{"major":2,"minor":17,...}}` y la UI no debe mostrar "Update Available".

### 4. Rollback (si algo falla)

```bash
pct shutdown 103
pct rollback 103 pre-npm-2171
pct start 103
```

Rollback borra el snapshot. Alternativa sin snapshot: restaurar `/data/database.sqlite` desde el backup y volver a `git checkout v2.14.0` + repetir paso 2.

## Sobre el "No seguro" del navegador

No es del servidor (verificado con Chrome/CDP: `isSecureContext=true`, sin mixed content; logs del NPM: todas las requests de la Mac entran por https 200). Causas probables en el cliente:

1. Pestaña vieja cargada por http → cerrar y abrir `https://nginx.aaronmoya.com.ar/nginx/proxy`.
2. Bookmark con `http://` → corregir a `https://`.
3. Proxy/MITM TLS en la Mac (Proxyman, Charles, WARP, antivirus) → desactivar y probar en ventana privada.
4. Reloj del sistema desfasado → `date` en Terminal debe coincidir (cert válido desde 17-nov-2026 13:46 -03).
