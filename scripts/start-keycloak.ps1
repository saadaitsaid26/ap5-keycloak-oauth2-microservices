# Starts Keycloak 19.0.3 in dev mode with realm import
# IMPORTANT: Keycloak 19.0.3 requires Java 17 (not Java 21 — ByteBuddy incompatibility).
#            This script explicitly sets JAVA_HOME to JDK 17.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$KcDir = Join-Path $Root "keycloak\server\keycloak-19.0.3"
$KcBat = Join-Path $KcDir "bin\kc.bat"

if (-not (Test-Path $KcBat)) {
    Write-Error "Keycloak 19.0.3 not found at $KcDir. Please extract keycloak-19.0.3.zip there."
}

# ---- Force JDK 17 (Keycloak 19 / ByteBuddy is incompatible with JDK 21) ----
$Java17Candidates = @(
    "C:\Users\saada\.jdks\ms-17.0.19",
    "C:\Program Files\Microsoft\jdk-17.0.11.9-hotspot",
    "C:\Program Files\Java\jdk-17",
    "C:\Program Files\Eclipse Adoptium\jdk-17.0.9+9"
)
$JavaHome17 = $Java17Candidates | Where-Object { Test-Path "$_\bin\java.exe" } | Select-Object -First 1
if ($JavaHome17) {
    Write-Host "Using JDK 17 at: $JavaHome17" -ForegroundColor Green
    $env:JAVA_HOME = $JavaHome17
    $env:PATH = "$JavaHome17\bin;" + $env:PATH
} else {
    Write-Warning "Could not auto-detect JDK 17. Keycloak 19 may fail with JDK 21. Set JAVA_HOME manually to JDK 17 path."
}

# Load .env if present
$EnvFile = Join-Path $Root ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
            [Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), "Process")
        }
    }
}

if (-not $env:KEYCLOAK_ADMIN) { $env:KEYCLOAK_ADMIN = "admin" }
if (-not $env:KEYCLOAK_ADMIN_PASSWORD) { $env:KEYCLOAK_ADMIN_PASSWORD = "change_me_admin_pwd" }

# Place realm export where Keycloak 19 --import-realm expects it (data/import/)
$ImportDir = Join-Path $KcDir "data\import"
New-Item -ItemType Directory -Force -Path $ImportDir | Out-Null
$RealmSrc = Join-Path $Root "keycloak\realm-export.json"
$RealmDst = Join-Path $ImportDir "security-lab-realm.json"
if (-not (Test-Path $RealmDst)) {
    Copy-Item $RealmSrc $RealmDst
    Write-Host "Copied realm export to $ImportDir for --import-realm." -ForegroundColor Cyan
}

Write-Host ""
Write-Host "Starting Keycloak 19.0.3 on http://localhost:8080 ..." -ForegroundColor Cyan
Write-Host "Admin console: http://localhost:8080/admin" -ForegroundColor Cyan
Write-Host "After Keycloak starts, run: .\scripts\setup-keycloak.ps1 (in another terminal)" -ForegroundColor Yellow
Write-Host ""
& $KcBat start-dev --import-realm
