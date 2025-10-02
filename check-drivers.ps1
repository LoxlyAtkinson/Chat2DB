Write-Host "=== DBISAM Driver Check ===" -ForegroundColor Cyan

# Check for DBISAM ODBC drivers
$found = $false

try {
    $drivers = Get-OdbcDriver | Where-Object { $_.Name -like "*DBISAM*" }
    if ($drivers) {
        Write-Host "Found DBISAM drivers:" -ForegroundColor Green
        $drivers | ForEach-Object { Write-Host "  - $($_.Name)" -ForegroundColor Green }
        $found = $true
    }
} catch {
    Write-Host "Could not check ODBC drivers: $($_.Exception.Message)" -ForegroundColor Yellow
}

if (-not $found) {
    Write-Host "No DBISAM ODBC drivers found" -ForegroundColor Red
    Write-Host "Install required: DBISAM ODBC Driver" -ForegroundColor Yellow
}

# Check DBISAM tool
$toolPath = "C:\Users\loxly\Desktop\dbsys_4.50_build_2.exe"
if (Test-Path $toolPath) {
    Write-Host "DBISAM tool found: $toolPath" -ForegroundColor Green
} else {
    Write-Host "DBISAM tool not found" -ForegroundColor Red
}

# Check IQRetail data
if (Test-Path "D:\IQRetail") {
    $datFiles = (Get-ChildItem "D:\IQRetail" -Recurse -Filter "*.dat" -ErrorAction SilentlyContinue).Count
    Write-Host "IQRetail found: $datFiles .dat files" -ForegroundColor Green
} else {
    Write-Host "IQRetail directory not found" -ForegroundColor Red
}

Write-Host "Check complete." -ForegroundColor Cyan