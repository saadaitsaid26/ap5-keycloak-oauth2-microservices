# Configures security-lab realm, demo users, passwords, and M2M client secret via Keycloak 19 Admin REST API
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$KcUrl = "http://localhost:8080"
$Realm = "security-lab"

# Load .env if present
$EnvFile = Join-Path $Root ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
            [Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), "Process")
        }
    }
}

$AdminUser = if ($env:KEYCLOAK_ADMIN) { $env:KEYCLOAK_ADMIN } else { "admin" }
$AdminPass = if ($env:KEYCLOAK_ADMIN_PASSWORD) { $env:KEYCLOAK_ADMIN_PASSWORD } else { "change_me_admin_pwd" }
$M2MSecret = if ($env:KEYCLOAK_M2M_CLIENT_SECRET) { $env:KEYCLOAK_M2M_CLIENT_SECRET } else { "change_me_m2m_secret" }
$UserPwd   = if ($env:DEMO_USER_PASSWORD) { $env:DEMO_USER_PASSWORD } else { "change_me_demo_pwd" }
$MgrPwd    = if ($env:DEMO_MANAGER_PASSWORD) { $env:DEMO_MANAGER_PASSWORD } else { "change_me_demo_pwd" }
$AdmPwd    = if ($env:DEMO_ADMIN_PASSWORD) { $env:DEMO_ADMIN_PASSWORD } else { "change_me_demo_pwd" }

Write-Host "Authenticating to Keycloak Admin REST API..." -ForegroundColor Cyan
$TokenResp = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/master/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type = "password"; client_id = "admin-cli"; username = $AdminUser; password = $AdminPass }
$Headers = @{ Authorization = "Bearer $($TokenResp.access_token)"; "Content-Type" = "application/json" }

# Import realm if missing
try {
    Invoke-RestMethod -Method Get -Uri "$KcUrl/admin/realms/$Realm" -Headers $Headers | Out-Null
    Write-Host "Realm '$Realm' already exists." -ForegroundColor Green
} catch {
    Write-Host "Importing realm '$Realm' from keycloak/realm-export.json..." -ForegroundColor Yellow
    $RealmJson = Get-Content (Join-Path $Root "keycloak\realm-export.json") -Raw
    Invoke-RestMethod -Method Post -Uri "$KcUrl/admin/realms" -Headers $Headers -Body $RealmJson | Out-Null
    Write-Host "Realm '$Realm' imported." -ForegroundColor Green
}

# Set passwords for demo users
$Passwords = @{ "user1" = $UserPwd; "manager1" = $MgrPwd; "admin1" = $AdmPwd }
foreach ($uname in $Passwords.Keys) {
    $users = Invoke-RestMethod -Method Get -Uri "$KcUrl/admin/realms/$Realm/users?username=$uname&exact=true" -Headers $Headers
    if ($users.Count -gt 0) {
        $uid = $users[0].id
        $pwdBody = @{ type = "password"; value = $Passwords[$uname]; temporary = $false } | ConvertTo-Json
        Invoke-RestMethod -Method Put -Uri "$KcUrl/admin/realms/$Realm/users/$uid/reset-password" -Headers $Headers -Body $pwdBody | Out-Null
        Write-Host "Updated password for $uname" -ForegroundColor Green
    }
}

# Set M2M client secret
$clients = Invoke-RestMethod -Method Get -Uri "$KcUrl/admin/realms/$Realm/clients?clientId=service-m2m-client" -Headers $Headers
if ($clients.Count -gt 0) {
    $cid = $clients[0].id
    $clients[0].secret = $M2MSecret
    Invoke-RestMethod -Method Put -Uri "$KcUrl/admin/realms/$Realm/clients/$cid" -Headers $Headers -Body ($clients[0] | ConvertTo-Json -Depth 10) | Out-Null
    Write-Host "Updated secret for service-m2m-client" -ForegroundColor Green
}
