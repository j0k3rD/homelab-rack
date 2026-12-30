#!/usr/bin/env python3
"""cast-tv: reproducir video en el TV (receptor Google Cast) desde el homelab.

Uso:
  cast-tv.py find              # descubre receptores Google Cast en la LAN (TV apagado => no aparece)
  cast-tv.py yt <id|url>       # castea un video de YouTube (v=, youtu.be/, shorts/)
  cast-tv.py url <url> [mime]  # castea media directo (mp4/hls), p.ej. stream directo de Jellyfin
  cast-tv.py status            # qué app está corriendo en el receptor
  cast-tv.py stop              # corta la reproducción y sale de la app

Corre en hermes (192.168.100.120, venv de ~/projects/homelab-rack/.venv).
Desde otro nodo tailnet: ssh hermes '~/projects/homelab-rack/.venv/bin/python ~/projects/homelab-rack/scripts/cast-tv.py ...'
"""
import sys, socket, re, concurrent.futures, urllib.request

NET = "192.168.100."
CAST_PORT = 8009


def scan():
    """Devuelve IPs con el puerto protobuf de Google Cast abierto."""
    def probe(i):
        ip = NET + str(i)
        s = socket.socket()
        s.settimeout(0.5)
        try:
            s.connect((ip, CAST_PORT))
            return ip
        except Exception:
            return None
        finally:
            s.close()
    with concurrent.futures.ThreadPoolExecutor(128) as ex:
        return [ip for ip in ex.map(probe, range(2, 255)) if ip]


def desc(ip):
    """friendlyName y modelo via DIAL (puerto 8008)."""
    try:
        xml = urllib.request.urlopen(f"http://{ip}:8008/ssdp/device-desc.xml", timeout=3).read().decode()
        name = re.search(r"<friendlyName>(.*?)</friendlyName>", xml)
        model = re.search(r"<modelDescription>(.*?)</modelDescription>", xml)
        return (name.group(1) if name else "?", model.group(1) if model else "?")
    except Exception as e:
        return ("?", str(e))


def connect(ip=None):
    import pychromecast

    ips = [ip] if ip else scan()
    if not ips:
        sys.exit("Sin receptor Google Cast en la LAN: el TV está apagado o el cast no está conectado.")
    c = pychromecast.Chromecast(ips[0])
    c.wait()
    print(f"Conectado a {c.device.friendly_name} ({ips[0]})")
    return c


def yt_id(v):
    m = re.search(r"(?:v=|youtu\.be/|shorts/|embed/)([\w-]{11})", v)
    return m.group(1) if m else v


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "find"

    if cmd == "find":
        ips = scan()
        if not ips:
            print("TV apagado / receptor cast offline.")
            return
        for ip in ips:
            name, model = desc(ip)
            print(f"{ip}  {name}  ({model})")
        return

    if cmd == "yt":
        if len(sys.argv) < 3:
            sys.exit("falta el id o URL de YouTube")
        c = connect()
        from pychromecast.controllers.youtube import YouTubeController

        vid = yt_id(sys.argv[2])
        ytc = YouTubeController()
        c.register_handler(ytc)
        ytc.play_video(vid)
        print(f"Cast de YouTube: {vid}")
        return

    if cmd == "url":
        if len(sys.argv) < 3:
            sys.exit("falta la URL del media")
        c = connect()
        mc = c.media_controller
        mc.play_media(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "video/mp4")
        mc.block_until_active()
        print("Reproduciendo.")
        return

    if cmd == "status":
        c = connect()
        st = c.status
        print(f"app_id={st.app_id} display_name={getattr(st, 'display_name', '?')} volume={st.volume_level:.2f}")
        mc = c.media_controller
        print(f"media: {mc.status.player_state} {mc.status.title or ''}")
        return

    if cmd == "stop":
        c = connect()
        c.quit_app()
        print("Playback detenido.")
        return

    sys.exit(__doc__)


if __name__ == "__main__":
    main()
