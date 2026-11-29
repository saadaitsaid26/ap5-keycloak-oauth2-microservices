# End-to-end validation script for Keycloak 19 (Part 1) and Microservices Security (Part 2)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$KcUrl = "http://localhost:8080"
$GwUrl = "http://localhost:8888"
$Realm = "security-lab"

# Load .env
$EnvFile = Join-Path $Root ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
            [Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), "Process")
        }
    }
}

$UserPwd   = if ($env:DEMO_USER_PASSWORD) { $env:DEMO_USER_PASSWORD } else { "change_me_demo_pwd" }
$MgrPwd    = if ($env:DEMO_MANAGER_PASSWORD) { $env:DEMO_MANAGER_PASSWORD } else { "change_me_demo_pwd" }
$AdmPwd    = if ($env:DEMO_ADMIN_PASSWORD) { $env:DEMO_ADMIN_PASSWORD } else { "change_me_demo_pwd" }
$M2MSecret = if ($env:KEYCLOAK_M2M_CLIENT_SECRET) { $env:KEYCLOAK_M2M_CLIENT_SECRET } else { "change_me_m2m_secret" }

function Decode-JwtPayload([string]$token) {
    $part = $token.Split('.')[1].Replace('-', '+').Replace('_', '/')
    switch ($part.Length % 4) { 2 { $part += '==' } 3 { $part += '=' } }
    $json = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($part))
    return $json | ConvertFrom-Json
}

Write-Host "=== PARTIE 1 : KEYCLOAK 19 & OAUTH2/OIDC ===" -ForegroundColor Yellow
$oidc = Invoke-RestMethod "$KcUrl/realms/$Realm/.well-known/openid-configuration"
Write-Host "[OK] OIDC Discovery issuer: $($oidc.issuer)" -ForegroundColor Green

# Test A: Password Grant (user1)
$tokUser = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/$Realm/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type="password"; client_id="postman-client"; username="user1"; password=$UserPwd; scope="openid profile email" }
$claimsUser = Decode-JwtPayload $tokUser.access_token
Write-Host "[OK] Test A (Password Grant user1): expires_in=$($tokUser.expires_in)s, roles=$($claimsUser.realm_access.roles -join ',')" -ForegroundColor Green

# Test C: Refresh Token
$tokRef = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/$Realm/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type="refresh_token"; client_id="postman-client"; refresh_token=$tokUser.refresh_token }
Write-Host "[OK] Test C (Refresh Token): new access_token issued (expires_in=$($tokRef.expires_in)s)" -ForegroundColor Green

# Test D: Client Credentials
$tokM2M = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/$Realm/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type="client_credentials"; client_id="service-m2m-client"; client_secret=$M2MSecret }
Write-Host "[OK] Test D (Client Credentials): refresh_expires_in=$($tokM2M.refresh_expires_in), has_refresh_token=$($null -ne $tokM2M.refresh_token)" -ForegroundColor Green

# Get manager1 and admin1 tokens
$tokMgr = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/$Realm/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type="password"; client_id="postman-client"; username="manager1"; password=$MgrPwd }
$tokAdm = Invoke-RestMethod -Method Post -Uri "$KcUrl/realms/$Realm/protocol/openid-connect/token" `
    -ContentType "application/x-www-form-urlencoded" `
    -Body @{ grant_type="password"; client_id="postman-client"; username="admin1"; password=$AdmPwd }

Write-Host "`n=== PARTIE 2 : MICROSERVICES SECURITY VIA API GATEWAY ($GwUrl) ===" -ForegroundColor Yellow

function Test-Endpoint([string]$Label, [string]$Url, [string]$Token, [int]$ExpectedStatus) {
    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    try {
        $resp = Invoke-WebRequest -Uri $Url -Headers $headers -UseBasicParsing
        $code = [int]$resp.StatusCode
    } catch {
        $code = [int]$_.Exception.Response.StatusCode
    }
    if ($code -eq $ExpectedStatus) {
        Write-Host "[PASS] $Label -> HTTP $code" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] $Label -> HTTP $code (expected $ExpectedStatus)" -ForegroundColor Red
        exit 1
    }
}

Test-Endpoint "1. Public endpoint (no token)" "$GwUrl/CUSTOMER-SERVICE/public/info" "" 200
Test-Endpoint "2. Protected endpoint (no token)" "$GwUrl/CUSTOMER-SERVICE/customers" "" 401
Test-Endpoint "3. Protected endpoint (invalid token)" "$GwUrl/CUSTOMER-SERVICE/customers" "invalid.jwt.token" 401
Test-Endpoint "4. USER on /myAccounts" "$GwUrl/ACCOUNT-SERVICE/myAccounts" $tokUser.access_token 200
Test-Endpoint "5. USER on /accounts (ADMIN)" "$GwUrl/ACCOUNT-SERVICE/accounts" $tokUser.access_token 403
Test-Endpoint "6. USER on /customers/stats (MANAGER)" "$GwUrl/CUSTOMER-SERVICE/customers/stats" $tokUser.access_token 403
Test-Endpoint "7. MANAGER on /customers/stats" "$GwUrl/CUSTOMER-SERVICE/customers/stats" $tokMgr.access_token 200
Test-Endpoint "8. ADMIN on /accounts" "$GwUrl/ACCOUNT-SERVICE/accounts" $tokAdm.access_token 200
Test-Endpoint "9. Inter-service Feign /accountDetails/AC-1-1" "$GwUrl/ACCOUNT-SERVICE/accountDetails/AC-1-1" $tokUser.access_token 200

Write-Host "`nALL END-TO-END SECURITY CHECKS PASSED!" -ForegroundColor Cyan
