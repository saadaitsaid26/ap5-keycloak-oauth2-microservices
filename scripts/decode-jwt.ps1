# Local JWT decoder for Test B (decodes Header and Payload without sending tokens to external services)
param(
    [Parameter(Mandatory = $true)]
    [string]$Token
)

function ConvertFrom-Base64Url([string]$Part) {
    $b64 = $Part.Replace('-', '+').Replace('_', '/')
    switch ($b64.Length % 4) {
        2 { $b64 += '==' }
        3 { $b64 += '=' }
    }
    $bytes = [Convert]::FromBase64String($b64)
    return [System.Text.Encoding]::UTF8.GetString($bytes)
}

$parts = $Token.Split('.')
if ($parts.Length -ne 3) {
    Write-Error "Invalid JWT format (expected 3 segments separated by '.')."
}

$header = ConvertFrom-Base64Url $parts[0] | ConvertFrom-Json
$payload = ConvertFrom-Base64Url $parts[1] | ConvertFrom-Json

Write-Host "=== JWT HEADER ===" -ForegroundColor Cyan
$header | ConvertTo-Json -Depth 5

Write-Host "`n=== JWT PAYLOAD (CLAIMS) ===" -ForegroundColor Cyan
$payload | ConvertTo-Json -Depth 10

if ($payload.exp) {
    $expUtc = [DateTimeOffset]::FromUnixTimeSeconds([long]$payload.exp).UtcDateTime
    Write-Host "`nExpires (UTC): $expUtc" -ForegroundColor Yellow
}
if ($payload.realm_access.roles) {
    Write-Host "Realm Roles  : $($payload.realm_access.roles -join ', ')" -ForegroundColor Green
}
if ($payload.resource_access) {
    Write-Host "Client Roles :" -ForegroundColor Green
    $payload.resource_access.PSObject.Properties | ForEach-Object {
        Write-Host "  - $($_.Name): $($_.Value.roles -join ', ')"
    }
}
