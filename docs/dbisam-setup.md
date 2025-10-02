# DBISAM ODBC Driver Setup Guide

## Overview
To enable full DBISAM database connectivity in Chat2DB, you need to install the DBISAM ODBC driver.

## Available DBISAM Tool
- **Location**: `C:\Users\loxly\Desktop\dbsys_4.50_build_2.exe`
- **Type**: GUI Application (2.7MB)
- **Description**: DBISAM Database System Manager v4.50 Build 2

## Installation Steps

### Step 1: Check Current ODBC Drivers
1. Open **Windows Control Panel** → **Administrative Tools** → **ODBC Data Sources (32-bit or 64-bit)**
2. Check if "DBISAM 4 ODBC Driver" is listed in the **Drivers** tab

### Step 2: Install DBISAM ODBC Driver
If the driver is not present:

1. **Run the DBISAM tool**:
   ```cmd
   "C:\Users\loxly\Desktop\dbsys_4.50_build_2.exe"
   ```

2. **Look for ODBC installation options** in the tool's interface
3. **Alternative sources**:
   - Check the IQRetail installation directory for ODBC driver files
   - Contact IQRetail support for the official DBISAM ODBC driver
   - Download from Elevate Software (original DBISAM creators)

### Step 3: Configure ODBC Data Source
Once the driver is installed:

1. Open **ODBC Data Sources**
2. Go to **System DSN** tab
3. Click **Add**
4. Select **DBISAM 4 ODBC Driver**
5. Configure with these settings:
   - **Data Source Name**: `IQRetail`
   - **Database**: `D:\IQRetail\IQEnterprise\001`
   - **Server**: (leave blank for local files)

### Step 4: Test Connection in Chat2DB
1. Start Chat2DB platform
2. Go to **Settings** page
3. Select **Ollama** as provider (already configured)
4. The DBISAM status should show as "Connected" once driver is installed

## Connection String Formats

### For Chat2DB Application
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\IQEnterprise\001;
```

### Alternative Formats
```
DSN=IQRetail;Database=D:\IQRetail\IQEnterprise\001;
DRIVER=DBISAM;DATABASE=D:\IQRetail\IQEnterprise\001;
```

## Troubleshooting

### Common Issues
1. **Driver not found**: Ensure DBISAM ODBC driver is properly installed
2. **Permission denied**: Run as Administrator
3. **File locked**: Close any running IQRetail applications
4. **Path issues**: Use full absolute paths in connection strings

### Test Command
You can test the connection using our test tool:
```cmd
cd "C:\Users\loxly\Desktop\Projects\Loxly - Personal Projects\Chat2DB\DbisamTest"
dotnet run
```

## Next Steps
Once the ODBC driver is installed:
1. **Database Schema Discovery** - Chat2DB will automatically detect all tables
2. **Natural Language Queries** - Ask questions like "Show me all customers"
3. **Cross-Table Analysis** - Query relationships between COMPANY, DEBTORS, QUOTES tables
4. **Business Intelligence** - Generate insights from your IQRetail data

## File Structure Discovered
Your IQRetail installation contains:
- **47 DBISAM tables** across multiple directories
- **Company data**: COMPANY.dat, COMPANYDEFAULTS.dat
- **Customer data**: DEBTORS.dat, CREDITRS.dat
- **Sales data**: QUOTES.dat
- **Configuration**: Configuration.dat, CONTROLS.dat
- **Event logs**: IQEvents.dat (22MB of data!)
- **Staff data**: Staff.dat
- **And many more business-critical tables**

Total: **154 files** discovered in D:\IQRetail directory structure.