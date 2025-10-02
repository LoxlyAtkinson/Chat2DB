# DBISAM ODBC Driver Detection and Setup
Write-Host "=== DBISAM ODBC Driver Detection ===" -ForegroundColor Cyan
Write-Host ""

# Check for DBISAM ODBC drivers in registry
Write-Host "Checking for installed DBISAM ODBC drivers..." -ForegroundColor Yellow

$drivers = @()

# Check 32-bit drivers
try {
    $key32 = "HKLM:\SOFTWARE\WOW6432Node\ODBC\ODBCINST.INI\ODBC Drivers"
    if (Test-Path $key32) {
        $odbcDrivers32 = Get-ItemProperty -Path $key32 -ErrorAction SilentlyContinue
        $odbcDrivers32.PSObject.Properties | Where-Object { $_.Name -like "*DBISAM*" } | ForEach-Object {
            $drivers += "32-bit: $($_.Name)"
        }
    }
} catch {
    Write-Host "Could not check 32-bit ODBC drivers" -ForegroundColor Red
}

# Check 64-bit drivers  
try {
    $key64 = "HKLM:\SOFTWARE\ODBC\ODBCINST.INI\ODBC Drivers"
    if (Test-Path $key64) {
        $odbcDrivers64 = Get-ItemProperty -Path $key64 -ErrorAction SilentlyContinue
        $odbcDrivers64.PSObject.Properties | Where-Object { $_.Name -like "*DBISAM*" } | ForEach-Object {
            $drivers += "64-bit: $($_.Name)"
        }
    }
} catch {
    Write-Host "Could not check 64-bit ODBC drivers" -ForegroundColor Red
}

if ($drivers.Count -gt 0) {
    Write-Host "✅ DBISAM ODBC drivers found:" -ForegroundColor Green
    foreach ($driver in $drivers) {
        Write-Host "   - $driver" -ForegroundColor Green
    }
} else {
    Write-Host "❌ No DBISAM ODBC drivers found" -ForegroundColor Red
    Write-Host "   You need to install the DBISAM ODBC driver" -ForegroundColor Yellow
}

Write-Host ""

# Check for DBISAM tool
Write-Host "Checking for DBISAM tools..." -ForegroundColor Yellow
$dbisamTool = "C:\Users\loxly\Desktop\dbsys_4.50_build_2.exe"

if (Test-Path $dbisamTool) {
    Write-Host "✅ DBISAM tool found: $dbisamTool" -ForegroundColor Green
    $fileInfo = Get-Item $dbisamTool
    Write-Host "   Size: $([math]::Round($fileInfo.Length / 1MB, 2)) MB" -ForegroundColor Cyan
    Write-Host "   Modified: $($fileInfo.LastWriteTime)" -ForegroundColor Cyan
} else {
    Write-Host "❌ DBISAM tool not found at expected location" -ForegroundColor Red
}

Write-Host ""

# Check for IQRetail data
Write-Host "Checking IQRetail data directory..." -ForegroundColor Yellow
$iqRetailPath = "D:\IQRetail"

if (Test-Path $iqRetailPath) {
    Write-Host "✅ IQRetail directory found: $iqRetailPath" -ForegroundColor Green
    
    # Count DBISAM files
    $datFiles = Get-ChildItem -Path $iqRetailPath -Recurse -Filter "*.dat" -ErrorAction SilentlyContinue
    $idxFiles = Get-ChildItem -Path $iqRetailPath -Recurse -Filter "*.idx" -ErrorAction SilentlyContinue
    
    Write-Host "   DBISAM data files (.dat): $($datFiles.Count)" -ForegroundColor Cyan
    Write-Host "   DBISAM index files (.idx): $($idxFiles.Count)" -ForegroundColor Cyan
    
    # Show some key files
    if ($datFiles.Count -gt 0) {
        Write-Host "   Key business files detected:" -ForegroundColor Cyan
        $keyFiles = $datFiles | Where-Object { $_.Name -match "(COMPANY|DEBTORS|QUOTES|Staff)" } | Select-Object -First 5
        foreach ($file in $keyFiles) {
            Write-Host "     - $($file.Name) ($([math]::Round($file.Length / 1KB, 1)) KB)" -ForegroundColor Gray
        }
    }
} else {
    Write-Host "❌ IQRetail directory not found at $iqRetailPath" -ForegroundColor Red
}

Write-Host ""

# Test Chat2DB API
Write-Host "Testing Chat2DB API..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/api/database/info" -Method GET -TimeoutSec 5
    Write-Host "✅ Chat2DB API is running" -ForegroundColor Green
    Write-Host "   Database: $($response.database)" -ForegroundColor Cyan
    Write-Host "   Provider: $($response.provider)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ Chat2DB API not responding" -ForegroundColor Red
    Write-Host "   Make sure the API server is running on http://localhost:5000" -ForegroundColor Yellow
}

Write-Host ""

# Summary and next steps
Write-Host "=== SUMMARY & NEXT STEPS ===" -ForegroundColor Cyan

if ($drivers.Count -gt 0) {
    Write-Host "🎉 READY: DBISAM driver is installed!" -ForegroundColor Green
    Write-Host "   You can now use Chat2DB with your DBISAM databases" -ForegroundColor Green
    Write-Host ""
    Write-Host "💡 Try this connection string:" -ForegroundColor Yellow
    Write-Host "   Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\IQEnterprise\001;" -ForegroundColor Gray
} else {
    Write-Host "🔧 SETUP NEEDED: Install DBISAM ODBC driver" -ForegroundColor Yellow
    Write-Host "   1. Run the DBISAM tool: $dbisamTool" -ForegroundColor Yellow
    Write-Host "   2. Look for ODBC driver installation options" -ForegroundColor Yellow
    Write-Host "   3. Or contact IQRetail support for the driver" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📖 Full setup guide: docs\dbisam-setup.md" -ForegroundColor Cyan