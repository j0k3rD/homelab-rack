# RustDesk client fix: apuntar al server del homelab (ejecutar en la PC, PowerShell)
# Uso: pegar en PowerShell de la PC (sesión remota RustDesk). Hace backup y reinicia RustDesk.
# OJO: al final corta la sesión remota (esperado).

function Fix-RustDeskConfig($p) {
    if (-not (Test-Path $p)) { Write-Host "No existe: $p"; return }
    Copy-Item $p "$p.bak" -Force -ErrorAction SilentlyContinue
    Write-Host "Backup: $p.bak"
    $t = Get-Content $p -Raw
    $t = $t -replace '(?m)^rendezvous_server\s*=.*$', "rendezvous_server = '100.67.109.69'"
    $t = $t -replace '(?m)^relay_server\s*=.*$',      "relay_server = '100.67.109.69'"
    $t = $t -replace '(?m)^key\s*=.*$',               "key = 'fAf8dnarIRS2kdtLfQO6gJQ28FGcb5Bvd4PY33xvqKw='"
    $t = $t -replace '(?m)^custom-rendezvous-server\s*=.*$', "custom-rendezvous-server = '100.67.109.69'"
    $t = $t -replace '(?m)^relay-server\s*=.*$',      "relay-server = '100.67.109.69'"
    if ($t -notmatch '(?m)^rendezvous_server') { $t = "rendezvous_server = '100.67.109.69'`n" + $t }
    if ($t -notmatch '(?m)^relay_server')     { $t += "`nrelay_server = '100.67.109.69'" }
    if ($t -notmatch '(?m)^key\s*=')          { $t += "`nkey = 'fAf8dnarIRS2kdtLfQO6gJQ28FGcb5Bvd4PY33xvqKw='" }
    Set-Content -Path $p -Value $t -Encoding UTF8
    Write-Host "Editado: $p"
    Get-Content $p
}

# Config del usuario actual
Fix-RustDeskConfig "$env:APPDATA\RustDesk\config\RustDesk2.toml"
# Config de perfil de servicio (si RustDesk corre como servicio)
Fix-RustDeskConfig "C:\Windows\System32\config\systemprofile\AppData\Roaming\RustDesk\config\RustDesk2.toml"

Write-Host "Estado servicio:"
Get-Service RustDesk -ErrorAction SilentlyContinue | Select-Object Name, Status

# Reiniciar RustDesk (corta la sesión remota)
Get-Process RustDesk -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
try { Restart-Service RustDesk -Force -ErrorAction SilentlyContinue } catch {}
Start-Process "C:\Program Files\RustDesk\RustDesk.exe" -ErrorAction SilentlyContinue
Write-Host "Listo. Reintenta conectar en unos segundos; primero avisame a mi para switchear la Mac."