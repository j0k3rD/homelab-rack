# RustDesk client fix v2 — apuntar al server del homelab (ejecutar en la PC)
# Corre como admin automáticamente (aceptá el UAC). Edita la config en TODOS los
# perfiles de usuario + servicio, y reinicia el proceso y el servicio RustDesk.
# Si lo corrés dentro de una sesión remota y no aparece UAC, abrí PowerShell como
# administrador (Win+X -> Terminal (Admin)) y pegá el script de nuevo.

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Re-lanzando como admin (acepta el UAC)..." -ForegroundColor Yellow
    Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    exit
}

function Fix-Cfg($p) {
    if (-not (Test-Path $p)) { Write-Host "no existe: $p"; return }
    Copy-Item $p "$p.bak" -Force -ErrorAction SilentlyContinue
    $t = Get-Content $p -Raw
    $t = $t -replace '(?m)^rendezvous_server\s*=.*$', "rendezvous_server = '100.67.109.69'"
    $t = $t -replace '(?m)^relay_server\s*=.*$',      "relay_server = '100.67.109.69'"
    $t = $t -replace '(?m)^key\s*=.*$',               "key = 'fAf8dnarIRS2kdtLfQO6gJQ28FGcb5Bvd4PY33xvqKw='"
    $t = $t -replace '(?m)^custom-rendezvous-server\s*=.*$', "custom-rendezvous-server = '100.67.109.69'"
    $t = $t -replace '(?m)^relay-server\s*=.*$',      "relay-server = '100.67.109.69'"
    if ($t -notmatch '(?m)^rendezvous_server') { $t = "rendezvous_server = '100.67.109.69'`n" + $t }
    if ($t -notmatch '(?m)^relay_server')     { $t += "`nrelay_server = '100.67.109.69'" }
    if ($t -notmatch '(?m)^key\s*=')          { $t += "`nkey = 'fAf8dnarIRS2kdtLfQO6gJQ28FGcb5Bvd4PY33xvqKw='" }
    # UTF-8 sin BOM (el BOM rompe el parser TOML de RustDesk)
    [System.IO.File]::WriteAllText($p, $t, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "OK: $p"
    Get-Content $p
}

# 1) Perfil actual + perfil de servicio
Fix-Cfg "$env:APPDATA\RustDesk\config\RustDesk2.toml"
Fix-Cfg "C:\Windows\System32\config\systemprofile\AppData\Roaming\RustDesk\config\RustDesk2.toml"
# 2) Cualquier otro usuario en C:\Users
Get-ChildItem C:\Users -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    $p = "$($_.FullName)\AppData\Roaming\RustDesk\config\RustDesk2.toml"
    if (Test-Path $p) { Fix-Cfg $p }
}
# 3) Estado del servicio
Write-Host "Servicio:"
Get-Service RustDesk -ErrorAction SilentlyContinue | Format-List Name,Status
# 4) Reiniciar proceso y servicio
Get-Process RustDesk -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
try { Restart-Service RustDesk -Force -ErrorAction SilentlyContinue } catch { Write-Host "servicio no reiniciado: $_" }
Start-Sleep 3
Start-Process "C:\Program Files\RustDesk\RustDesk.exe" -ErrorAction SilentlyContinue
Write-Host "LISTO - avisá que corra el bot para verificar registro en hbbs"