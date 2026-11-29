# Starts all 4 Spring Boot microservices in order (Discovery -> Gateway -> Customer -> Account)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

$Services = @(
    @{ Name = "discovery-service"; Port = 8761; Wait = 10 },
    @{ Name = "api-gateway";       Port = 8888; Wait = 6 },
    @{ Name = "customer-service";  Port = 8081; Wait = 6 },
    @{ Name = "account-service";   Port = 8082; Wait = 6 }
)

foreach ($svc in $Services) {
    $pom = Join-Path $Root "backend\$($svc.Name)\pom.xml"
    Write-Host "Launching $($svc.Name) on port $($svc.Port)..." -ForegroundColor Cyan
    Start-Process -FilePath "mvn" -ArgumentList "-f `"$pom`" spring-boot:run" -WindowStyle Minimized
    Start-Sleep -Seconds $svc.Wait
}
Write-Host "All microservices launched! Eureka: http://localhost:8761 | Gateway: http://localhost:8888" -ForegroundColor Green
