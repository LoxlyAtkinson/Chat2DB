# Chat2DB User Guide

**Version 2.0 | Last Updated: October 2025**

---

## 📖 About This Guide

Welcome to Chat2DB, a natural language interface for your databases. This guide will help you:
- Connect to databases (SQL Server, PostgreSQL, MySQL, SQLite, DBISAM)
- Ask questions in plain English and get SQL-backed answers
- Verify AI responses for accuracy
- Troubleshoot common issues

**Target Audience:** Database users, analysts, and developers who want to query databases using natural language instead of writing SQL.

⚠️ **IMPORTANT: Chat2DB has TWO user interfaces**

This guide documents the **Simple HTML Frontend** (the default interface served at `http://localhost:5176`).

**Interface Options:**
1. **Simple HTML Frontend** (This Guide) - Single-page interface, file-based configuration
2. **React SPA** (Advanced) - Multi-page app with Settings UI, requires separate build - See [React SPA Guide](User%20Guide%20-%20React%20SPA.md)

**How to Use This Guide:**
- **New users**: Start with the [Quick Start Checklist](#quick-start-checklist-) (5 minutes to your first query)
- **Experienced users**: Jump to specific sections using the table of contents
- **Troubleshooting**: See [Section 6: Troubleshooting](#6-troubleshooting)

---

## Table of Contents

1. [Quick Start Checklist ⭐](#quick-start-checklist-)
2. [Getting Started](#1-getting-started)
3. [Settings Configuration](#2-settings-configuration)
4. [Chat Interface](#3-chat-interface)
5. [Data Sources](#4-data-sources)
6. [Connection Strings Reference](#5-connection-strings-reference)
7. [Troubleshooting](#7-troubleshooting)
8. [Tips & Best Practices](#8-tips--best-practices)
9. [Appendix](#9-appendix)

---

## Quick Start Checklist ⭐

⏱️ **5-minute path to your first working query**

### Prerequisites
- [ ] .NET 8 SDK installed
- [ ] Ollama installed and running (download from https://ollama.ai) **OR** OpenAI API key
- [ ] A database with sample data (see [connection string examples](#5-connection-strings-reference))

### Steps

**1. Start the Backend API**
```bash
cd "c:\Users\loxly\Desktop\Projects\Loxly - Personal Projects\Chat2DB"
dotnet run --project src/DatabaseChatApp.Api --urls http://localhost:5176
```
- **Expected outcome**: Console displays `Now listening on: http://localhost:5176`
- **If it fails**: Check port 5176 is not in use: `netstat -ano | findstr :5176`

**2. Open the Application**
- Open browser and navigate to: `http://localhost:5176`
- **Expected outcome**: Landing page with "Chat2DB - Database Chat" header and three navigation tabs (Chat, Data Sources, Settings)
- **What to look for**:
  - Header at top with "INSIGHT WORKSPACE" title
  - Sidebar on left with three menu items
  - Main content area on right

**3. Configure Settings (MANDATORY FIRST STEP)**

⚠️ **WARNING**: You MUST configure Settings before using Chat. Skipping this step will result in errors.

- **Location**: Click **"Settings"** in left sidebar (gear icon, third item from top)
- **Expected outcome**: Settings page with "AI Provider Settings" section at top

**For Ollama (Local AI - Recommended for Testing):**

a. **Select Ollama Provider**
   - **Location**: Top of "AI Provider Settings" section
   - **Action**: Click **"Ollama"** button (middle of three buttons: Ollama, OpenAI, Azure)
   - **Expected outcome**: Button turns cyan (light blue), Ollama Configuration panel appears below

b. **Configure Ollama Connection**
   - **Base URL field** (first input field):
     - Default value: `http://localhost:11434`
     - **Action**: Leave as default (don't change unless Ollama runs on different port)
   - **Model dropdown** (second field):
     - **Location**: Below Base URL field
     - **Action**: Click dropdown, select **"llama3.1:8b"** (recommended) or **"sqlcoder:latest"**
     - Available options: llama3.1:8b, codellama:13b, sqlcoder:latest, qwen2.5:7b

c. **Test Connection (CRITICAL STEP)**
   - **Location**: Bottom of Ollama Configuration panel, "Connection Status" section
   - **Action**: Click **"Test Connection"** button (gray button, right side of status section)
   - **Wait**: 3-5 seconds for result

   **Possible outcomes:**
   - ✅ **"✓ Connected" (green text)**: Success! Proceed to step d.
   - ❌ **"✗ Disconnected" (red text)**: Ollama is not running
     - **Fix**: Click **"Start Ollama"** button (cyan button, appears next to Test Connection)
     - **Wait**: 10 seconds for Ollama to start
     - **Action**: Click **"Test Connection"** again
     - **If still red**: Open Command Prompt and run `ollama serve` manually, then retest
   - ❌ **"✗ Error" (red text with error message)**: Invalid URL or Ollama not installed
     - **Fix**: Verify Ollama is installed (`ollama --version` in Command Prompt)
     - Check Base URL matches Ollama port (default: 11434)

d. **Save Settings**
   - **Location**: Bottom of AI Provider Settings section
   - **Action**: Click **"Save Settings"** button (emerald green button, full width)
   - **Expected outcome**: Green checkmark message "✓ Settings saved successfully" appears for 2 seconds
   - **If red error message**: Check browser console (F12) for technical details, or see [Troubleshooting](#7-troubleshooting)

**4. Navigate to Chat Interface**
- **Location**: Click **"Chat"** in left sidebar (message icon, first item from top)
- **Expected outcome**: Chat page with three main sections:
  - Top: "Active connection" panel with database connection controls
  - Middle: "Conversation" section with empty state message "Ready to explore your data?"
  - Bottom: Chat input field with placeholder "Ask a question about your database..."

**5. Configure Database Connection**

⚠️ **WARNING**: You need a database connection before asking questions.

- **Location**: Top of Chat page, "Active connection" panel

a. **Select Database Provider**
   - **Location**: Left side of connection panel, "DATABASE PROVIDER" dropdown
   - **Action**: Click dropdown, select database type (SQL Server, PostgreSQL, MySQL, SQLite, or DBISAM)
   - **For testing**: Select **"SQL Server"** (easiest to test with LocalDB)

b. **Enter Connection String**
   - **Location**: Right side of connection panel, large text area labeled "CONNECTION STRING"
   - **Action**: Paste connection string from examples below:

   **SQL Server (LocalDB - for testing):**
   ```
   Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
   ```

   **SQLite (file-based - easiest):**
   ```
   Data Source=C:\databases\demo.db;
   ```

   💡 **TIP**: See [Section 5: Connection Strings Reference](#5-connection-strings-reference) for more examples

c. **Test Database Connection**
   - **Location**: Bottom-right of connection panel
   - **Action**: Click **"Test connection"** button (gradient cyan-to-emerald button)
   - **Expected outcome**: Status message below connection string shows:
     - ✅ "Connected to ChatDbDev via SqlServer" (green text)
   - **If error message**:
     - Check connection string format matches database type
     - Verify database exists and is accessible
     - See [Troubleshooting: Connection Problems](#71-connection-problems)

**6. Verify System Health (IMPORTANT)**

Before asking questions, verify all services are running:

- **Location**: Top-right of conversation section header, look for **three colored dots** with text "Systems stable"
- **Expected outcome**: All three dots are **green**:
  - API Server (green dot)
  - Database (green dot)
  - Ollama AI (green dot)

- **Action**: Click the status button to expand the health panel
- **Expected outcome**: Panel shows detailed status:
  ```
  API Server: ● Healthy
  Database:   ● Healthy
  Ollama AI:  ● Healthy
  ```

- **If any dots are red**:
  - Click the status button to see details
  - Fix the failing service (see [Troubleshooting](#7-troubleshooting))
  - Click "Refresh status" button (bottom of health panel)
  - **Do NOT proceed** until all services are green

**7. Ask Your First Question**

- **Location**: Bottom of conversation section, chat input field
- **Action**: Type test question: `How many users do I have?`
- **Alternative questions**:
  - `Show me all tables in the database`
  - `What are the column names in the Users table?`
  - `How many records are in the Orders table?`

- **Action**: Click **"Send"** button (cyan button to right of input) or press **Enter**

- **Expected behavior**:
  - Input field clears
  - User message appears immediately: "You: How many users do I have?"
  - Processing indicator appears at top-right: "Processing... 5s" (counter increases)
  - After 30 seconds: Yellow warning box appears: "⚠️ Complex query processing... still working" (this is NORMAL for Ollama)
  - After 30-90 seconds: Bot response appears with three tabs (Insight, SQL, Data)

⏱️ **TIMING EXPECTATIONS**:
- First query after starting Ollama: 60-90 seconds (model loading)
- Subsequent queries: 30-60 seconds
- Simple queries (table list, counts): 20-40 seconds
- Complex queries (joins, aggregations): 40-90 seconds

**8. Read the AI Response**

When response appears, you'll see three tabs:

**Tab 1: Insight (default view)**
- **What to look for**: Natural language answer
- **Example**: "You have 3 users in the Users table."
- **Verification question**: Does this directly answer your question?

**Tab 2: SQL**
- **Location**: Click **"SQL"** tab (above response text)
- **What to look for**: Generated SQL query
- **Example**:
  ```sql
  SELECT COUNT([Id]) FROM [Users]
  ```
- **Verification questions**:
  - Are table names correct?
  - Are column names correct?
  - Does the SQL logic match your question?

**Tab 3: Data**
- **Location**: Click **"Data"** tab (above response text)
- **What to look for**: Raw query results in table format
- **Example**: Table with one row showing `UserCount: 3`
- **Verification**: This is the ground truth - compare to Insight answer

**9. Verify Answer Accuracy (CRITICAL STEP)**

📍 **Location**: Right sidebar on Chat page (may need to scroll)

- **Panel title**: "Manual Verification"
- **Action**: Find sample query card (e.g., "Count users" or "List tables")
- **Action**: Click **"Run verification"** button (green button at bottom of card)
- **Expected outcome**: Status indicator at top of card changes:
  - ⏳ "Running" (cyan text with spinner) → Wait 30-60 seconds
  - ✅ "Matches manual result" (green text with checkmark) → Success! AI is correct
  - ⚠️ "Mismatch" (amber text with warning icon) → AI answer differs from manual query (investigate)
  - ❌ "Error" (red text) → Verification failed (see error message)

💡 **TIP**: Always verify AI answers for critical queries. The verification panel runs the same query manually and compares results.

**10. Success Confirmation**

✅ **You've completed your first verified query if:**
- AI responded with natural language answer (Insight tab)
- Generated SQL looks correct (SQL tab)
- Results table shows data (Data tab)
- Manual verification shows green checkmark (Matches manual result)

🎉 **Congratulations! You're ready to explore your database with natural language.**

---

## 1. Getting Started

### 1.1 System Requirements

**Software Prerequisites:**
- **.NET 8 SDK** (https://dotnet.microsoft.com/download)
- **Ollama** (https://ollama.ai) for local AI **OR** OpenAI API key (https://platform.openai.com)
- **Web browser**: Chrome, Edge, Firefox (latest versions)

**Supported Databases:**
- SQL Server (2016+), Azure SQL Database, SQL Server LocalDB
- PostgreSQL (10+)
- MySQL (5.7+)
- SQLite (3+)
- DBISAM (4.x with ODBC driver)

**Hardware Recommendations:**
- **For Ollama**: 8GB RAM minimum, 16GB recommended (LLMs are memory-intensive)
- **CPU**: Multi-core processor (Ollama uses CPU for inference on most systems)
- **Disk**: 10GB free space for Ollama models

### 1.2 Installation

**Step 1: Install .NET 8 SDK**
1. Download from https://dotnet.microsoft.com/download
2. Run installer
3. Verify: Open Command Prompt and run `dotnet --version` (should show 8.x.x)

**Step 2: Install Ollama (for local AI)**
1. Download from https://ollama.ai
2. Run installer
3. Verify: Open Command Prompt and run `ollama --version`
4. Pull recommended model: `ollama pull llama3.1:8b` (wait 5-10 minutes for 4.6GB download)

**Step 3: Clone/Download Chat2DB**
```bash
git clone <repository-url>
cd Chat2DB
```

**Step 4: Restore Dependencies**
```bash
dotnet restore
```

**Step 5: Start Backend API**
```bash
dotnet run --project src/DatabaseChatApp.Api --urls http://localhost:5176
```

Keep this terminal open (backend must run continuously).

**Step 6: Open Application**
- Browser: http://localhost:5176

### 1.3 First Launch

**What You'll See:**
- Landing page with dark theme (slate background)
- Left sidebar with navigation: Chat, Data Sources, Settings
- Main content area showing Chat interface (default view)

**Initial Configuration Required:**
1. Settings → AI Provider (Ollama/OpenAI/Azure)
2. Chat → Database Connection

**What to Avoid:**
- ❌ Don't skip Settings configuration (chat won't work without AI provider)
- ❌ Don't close backend terminal (API must stay running)
- ❌ Don't use Chat before testing connections (wastes time on error messages)

---

## 2. Settings Configuration

**Purpose:** Configure AI providers (Ollama, OpenAI, Azure) and database settings.

**Location:** Click **"Settings"** in left sidebar (gear icon, third menu item)

### 2.1 AI Provider Settings

#### 2.1.1 Ollama Configuration (Local AI)

**When to use:** Development, testing, offline usage, cost-free querying

**Location:** Settings page → AI Provider Settings section → Click "Ollama" button

**Configuration Steps:**

1. **Select Ollama Provider**
   - **Button location**: Top of AI Provider Settings section (middle of three buttons)
   - **Action**: Click **"Ollama"**
   - **Visual indicator**: Button turns cyan (light blue background)

2. **Base URL**
   - **Field label**: "Base URL"
   - **Default value**: `http://localhost:11434`
   - **When to change**: Only if you configured Ollama on a different port
   - **For remote Ollama**: `http://remote-server:11434` (replace remote-server with actual hostname)

3. **Model Selection**
   - **Field label**: "Model"
   - **Field type**: Dropdown
   - **Options**:
     - `llama3.1:8b` - **Recommended** (best balance of speed and accuracy)
     - `codellama:13b` - Better for complex queries (slower, 7GB RAM needed)
     - `sqlcoder:latest` - Specialized for SQL generation (faster, less explanation)
     - `qwen2.5:7b` - Multilingual support

   💡 **TIP**: Start with `llama3.1:8b`. Try `sqlcoder:latest` if you want faster responses with less explanation.

4. **Connection Status**
   - **Section label**: "Connection Status"
   - **Location**: Bottom of Ollama Configuration panel (bordered section)
   - **Status indicators**:
     - ✅ "✓ Connected" (green) - Ready to use
     - ❌ "✗ Disconnected" (red) - Ollama not running (click "Start Ollama" button)
     - ⏳ "⏳ Checking..." (yellow) - Test in progress
     - ❌ "✗ Error: [message]" (red) - Configuration problem (see error message)

5. **Test Connection**
   - **Button label**: "Test Connection" (gray button when idle, shows spinner when testing)
   - **Location**: Right side of Connection Status section
   - **Action**: Click button
   - **Wait time**: 3-5 seconds
   - **Expected outcome**: Status changes to "✓ Connected" (green)

   **If disconnected**:
   - **Button appears**: "Start Ollama" (cyan button, appears next to Test Connection when disconnected)
   - **Action**: Click "Start Ollama"
   - **Wait**: 10 seconds for Ollama service to start
   - **Action**: Click "Test Connection" again
   - **If still failing**: See [Troubleshooting: Ollama Connection Issues](#711-ollama-connection-issues)

6. **Save Settings**
   - **Button label**: "Save Settings" (emerald green, full-width button)
   - **Location**: Bottom of AI Provider Settings section
   - **Action**: Click button
   - **Expected outcome**: Green message "✓ Settings saved successfully" appears for 2 seconds

**What to Avoid:**
- ❌ Don't save settings while status shows "Disconnected" (chat won't work)
- ❌ Don't change Base URL unless you know Ollama is on a different port
- ❌ Don't select models you haven't downloaded (`ollama pull <model-name>` to download)

#### 2.1.2 OpenAI Configuration (Cloud API)

**When to use:** Production, faster responses, GPT-4 access, no local hardware needed

**Location:** Settings page → AI Provider Settings → Click "OpenAI" button

**Configuration Steps:**

1. **Select OpenAI Provider**
   - **Button location**: Top of AI Provider Settings section (left button of three)
   - **Action**: Click **"OpenAI"**
   - **Visual indicator**: Button turns cyan

2. **API Key**
   - **Field label**: "API Key"
   - **Field type**: Password input (obscured text)
   - **Placeholder**: `sk-...`
   - **Where to get**: https://platform.openai.com/api-keys
   - **Format**: Starts with `sk-` followed by 48 characters
   - **Action**: Paste API key (Ctrl+V)

   ⚠️ **SECURITY WARNING**: API keys are stored in browser local storage. For production:
   - Use environment variables (see [appsettings.json](src/DatabaseChatApp.Api/appsettings.json))
   - Never commit API keys to version control
   - Rotate keys regularly

3. **Model Selection**
   - **Field label**: "Model"
   - **Field type**: Dropdown
   - **Options**:
     - `gpt-3.5-turbo` - **Recommended** (fast, cost-effective, good accuracy)
     - `gpt-4` - Best accuracy (slower, 10x more expensive)
     - `gpt-4-turbo` - Fast GPT-4 (balanced cost/performance)

   💡 **TIP**: Start with `gpt-3.5-turbo` for testing. Upgrade to `gpt-4` only if answers are insufficient.

4. **Test Connection**
   - **Button label**: "Test Connection"
   - **Action**: Click button
   - **Wait time**: 2-5 seconds
   - **Expected outcome**: Status shows "✓ Connected"
   - **If error**: Check API key format (must start with `sk-`)

5. **Save Settings**
   - **Button label**: "Save Settings"
   - **Action**: Click button
   - **Expected outcome**: Green confirmation message

**Cost Considerations:**
- gpt-3.5-turbo: ~$0.002 per query (average)
- gpt-4: ~$0.02 per query (average)
- See current pricing: https://openai.com/pricing

#### 2.1.3 Azure OpenAI Configuration (Enterprise)

**When to use:** Enterprise deployments, compliance requirements, data sovereignty

**Location:** Settings page → AI Provider Settings → Click "Azure" button

**Configuration Steps:**

1. **Select Azure Provider**
   - **Button location**: Top of AI Provider Settings section (right button of three)
   - **Action**: Click **"Azure"**

2. **API Key**
   - **Field label**: "API Key"
   - **Where to get**: Azure Portal → Azure OpenAI Service → Keys and Endpoint
   - **Format**: 32-character hex string

3. **Endpoint**
   - **Field label**: "Endpoint"
   - **Placeholder**: `https://your-resource.openai.azure.com`
   - **Where to get**: Azure Portal → Azure OpenAI Service → Keys and Endpoint
   - **Format**: HTTPS URL ending in `.openai.azure.com`

4. **Deployment Name**
   - **Field label**: "Deployment Name"
   - **Placeholder**: `gpt-35-turbo`
   - **Where to get**: Azure Portal → Azure OpenAI Service → Deployments
   - **Format**: The name you assigned to your deployment (e.g., `gpt-35-turbo`, `my-gpt4-deployment`)

5. **Test Connection**
   - **Action**: Click "Test Connection" button
   - **Expected outcome**: Status shows "✓ Connected"

6. **Save Settings**
   - **Action**: Click "Save Settings"

### 2.2 Database Settings

**Purpose:** Configure DBISAM integration and data source discovery

**Location:** Settings page → Scroll to "Database Settings" section (below AI Provider Settings)

#### DBISAM Configuration

**Purpose:** Enable DBISAM database connectivity via ODBC driver

**Location:** Settings page → Database Settings section → DBISAM Configuration card

**Configuration Steps:**

**1. Install DBISAM ODBC Driver (Prerequisites)**
   - Download DBISAM 4 ODBC Driver from ElevateSoft (https://www.elevatesoft.com)
   - Run installer with administrator privileges
   - Verify installation:
     - **Windows**: Control Panel → Administrative Tools → ODBC Data Sources (64-bit)
     - **Check**: "Drivers" tab should list "DBISAM 4 ODBC Driver"

**2. Check Driver Status**
   - **Location**: DBISAM Configuration card → Driver Status panel
   - **Visual**: Dark panel with "ODBC Driver Status:" label
   - **Status Indicators**:
     - `✓ Installed` (green text) - Driver detected and ready
     - `⚠ Not Detected` (yellow text) - Driver not found, install required
   - **Help text**: If not installed, gray text below status: "Install the DBISAM ODBC driver to enable database connectivity"

**3. Enter Connection String**
   - **Location**: Below driver status panel
   - **Label**: "Connection String" (white text, small)
   - **Field**: Large text input with dark background
   - **Placeholder**: `Driver={DBISAM 4 ODBC Driver};Database=C:\path\to\database;...`
   - **Example shown below field** (gray text):
     ```
     Example: Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;
     ```
   - **Action**: Type or paste your DBISAM connection string

**4. Test Connection**
   - **Location**: Below connection string input
   - **Button**: "Test Connection" (cyan button, disabled when empty/testing)
   - **Status indicator**: Real-time connection status badge next to button
     - `⏳ Checking...` (yellow) - Test in progress
     - `✓ Connected` (green) - Success
     - `✗ Disconnected` (red) - Failed to connect
     - `✗ Error` (red) - Driver or configuration issue
   - **Action**: Click "Test Connection" button

**5. Review Test Results**
   - **Success (Green Panel)**:
     ```
     ✓ Connected to IQRetail (47 tables)
     ```
     - Shows database name extracted from connection
     - Shows table count from schema scan
   - **Error (Red Panel)**:
     ```
     DBISAM ODBC driver not found. Please install the driver before continuing.
     ```
     - User-friendly error message
     - Troubleshooting guidance
   - **Warning (Yellow Panel)**:
     ```
     Connection test failed. Check your connection string.
     ```
     - Indicates configuration issue

**Connection String Format:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;
```

**Components:**
- `Driver={DBISAM 4 ODBC Driver}` - ODBC driver name (exact match required, including braces)
- `Database=D:\IQRetail\Data` - Full path to DBISAM database directory
- Path must exist and contain DBISAM database files (*.dat, *.idx, etc.)

**Advanced Connection Options:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;User ID=admin;Password=pass123;
```

**Troubleshooting:**
- **Error: "Driver not found"**
  - Solution: Install DBISAM ODBC driver (see step 1)
  - Verify: Check ODBC Data Sources control panel
- **Error: "Invalid path"**
  - Solution: Verify database directory exists
  - Check: Path spelling and drive letter
- **Error: "Connection timeout"**
  - Solution: Check if files are locked by another application
  - Try: Close other database tools accessing the same files
- **Status shows "⚠ Not Detected" but driver is installed**
  - Solution: Restart application after driver installation
  - Check: Use 64-bit ODBC driver for 64-bit application

#### Data Source Discovery

**Purpose:** Scan directories for database files (SQLite, DBISAM)

**Usage:**
- **Last scan info**: Shows timestamp of last scan
- **Files discovered**: Count of database files found
- **Database count**: Number of accessible databases

**To trigger scan:** See [Section 4: Data Sources](#4-data-sources)

---

## 3. Chat Interface

**Purpose:** Ask natural language questions about your database and receive SQL-backed answers.

**Location:** Click **"Chat"** in left sidebar (message icon, first menu item)

### 3.1 Connection Panel

**Location:** Top section of Chat page

#### 3.1.1 Database Provider Selection

- **Label**: "DATABASE PROVIDER" (uppercase, small gray text)
- **Field type**: Dropdown
- **Location**: Left column of connection panel
- **Options**:
  - SQL Server (SQL icon)
  - PostgreSQL (elephant icon)
  - MySQL (dolphin icon)
  - SQLite (feather icon)
  - DBISAM (database icon)

**Action**: Click dropdown, select your database type

💡 **TIP**: Selection affects connection string format validation and sample queries.

#### 3.1.2 Connection String Entry

- **Label**: "CONNECTION STRING" (uppercase, small gray text)
- **Field type**: Large text area (7rem height)
- **Location**: Right column of connection panel
- **Placeholder**: "Paste or compose the connection string for your database"
- **Visual style**: Dark background (slate), cyan border when focused

**Action**: Paste or type connection string (see [Section 5: Connection Strings Reference](#5-connection-strings-reference))

**Example entry:**
```
Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
```

#### 3.1.3 Show Sample Toggle

**Purpose:** Display sample connection strings for selected provider

- **Button labels**: "Show sample" / "Hide sample" (toggles)
- **Location**: Top-right of connection panel header
- **Action**: Click to toggle sample display

**When clicked (Show sample):**
- Sample box appears below provider dropdown
- Shows example connection string for selected provider
- Includes help text explaining components

**Example sample (SQL Server):**
```
Sample connection:
Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;

This connects to SQL Server LocalDB instance with Windows authentication.
```

#### 3.1.4 Test Connection

- **Button label**: "Test connection" (idle) / "Testing connection..." (active)
- **Location**: Bottom-right of connection panel
- **Visual style**: Gradient cyan-to-emerald, disabled state shows reduced opacity
- **Action**: Click button

**Possible outcomes:**

| Status | Message Location | Text | Color | Meaning |
|--------|-----------------|------|-------|---------|
| Success | Below connection string | "Connected to ChatDbDev via SqlServer." | Green | Connection successful |
| Failure | Below connection string | "Connection failed: Cannot open database" | Red | Invalid connection string or database unavailable |
| Timeout | Below connection string | "Connection timeout after 30 seconds" | Amber | Network issue or slow database |

**If connection fails:**
1. Verify connection string format matches provider
2. Check database exists and is running
3. Verify credentials (username/password)
4. Check network connectivity (for remote databases)
5. See [Troubleshooting: Connection Problems](#71-connection-problems)

### 3.2 Conversation Section

**Location:** Middle section of Chat page (main content area)

#### 3.2.1 Section Header

- **Title**: "Conversation"
- **Connection status**: "Connected to [database] via [provider]." (displays after successful connection test)
- **System health button**: Top-right of header
  - **Default**: "Systems stable" with three green dots (API Server, Database, Ollama AI)
  - **Degraded**: "Service alerts" with yellow/red dots
  - **Action**: Click to expand health panel

#### 3.2.2 Health Panel (expandable)

**Purpose:** Monitor service status before and during queries

**Location:** Expands from top of conversation section

**Action to open:** Click "Systems stable" or "Service alerts" button

**Display:**
```
Service Status

API Server: ● Healthy
Database:   ● Healthy
Ollama AI:  ● Healthy

[Refresh status] [Close]
```

**Status indicators:**
- **● Green dot + "Healthy"**: Service operational
- **● Amber dot + "Degraded"**: Service slow or partial functionality
- **● Red dot + "Offline"**: Service unavailable

**Buttons:**
- **"Refresh status"** (bottom-left): Click to re-check all services
- **"Close"** (top-right): Close panel (or click health button again)

💡 **TIP**: Always check health panel before submitting important queries. Red or amber dots indicate problems that will cause errors.

#### 3.2.3 Processing Indicator

**Purpose:** Show query progress and elapsed time

**Location:** Top-right of conversation section (appears during query processing)

**Display states:**

**Normal state (0-30 seconds):**
```
Processing... 12s [spinner icon]
```

**Warning state (30+ seconds):**
```
⚠️ Complex query processing... 45s

[Yellow box appears with message:]
This query is taking longer than usual. Complex schemas or large datasets may require 1-3 minutes.
Ollama is still processing - your query has NOT failed.

[Cancel] button available
```

**What to do:**
- **0-30 seconds**: Wait normally (expected for Ollama)
- **30-90 seconds**: Wait (normal for complex queries or first query after Ollama start)
- **90+ seconds**: Consider clicking "Cancel" and simplifying query
- **180 seconds**: Automatic timeout (cancel and retry)

⏱️ **TIMING REFERENCE**:
| Query Type | Expected Time |
|-----------|--------------|
| List tables | 20-40 seconds |
| Simple count | 30-50 seconds |
| Single table query | 40-60 seconds |
| Join query (2-3 tables) | 50-80 seconds |
| Complex aggregation | 60-120 seconds |
| First query after Ollama start | 60-90 seconds (model loading) |

#### 3.2.4 Message Display Area

**Location:** Main area of conversation section

**Visual style:**
- Dark background (slate-950/40)
- Max height: 28rem with vertical scroll
- Rounded corners

**Empty State (no messages yet):**
```
[Message circle icon]

Ready to explore your data?

Type a question about your database in the input field below,
or click one of these example queries to get started:

[Show me all the tables in my database]
[What are the most recent records?]
[How many users do I have?]
```

**Action**: Click any example query button to populate input field

#### 3.2.5 Message Cards

**User Messages:**
- **Visual style**: Emerald border (border-emerald-500/30), light emerald background
- **Header**: "YOU" (uppercase)
- **Content**: Your question text
- **Example**:
  ```
  ┌─ YOU ───────────────────────────────┐
  │ How many users do I have?            │
  └──────────────────────────────────────┘
  ```

**Bot Messages:**
- **Visual style**: Cyan border (border-cyan-500/30), dark slate background
- **Header**: "ASSISTANT" (uppercase)
- **Tags**: Shows "SQL" and/or "DATA" badges if query was executed
- **Three tabs**: Insight (default), SQL, Data

**Bot Message Structure:**
```
┌─ ASSISTANT ─────────────────── [SQL] [DATA]
│
│ [Insight] [SQL] [Data]  ← Tab buttons
│
│ [Tab content appears here]
│
└──────────────────────────────────────────
```

### 3.3 Understanding Response Tabs

#### 3.3.1 Insight Tab (Default View)

**Purpose:** Natural language answer to your question

**What you'll see:**
- Conversational explanation
- Key findings summarized
- Direct answer to your question

**Example:**
```
Question: How many users do I have?

Insight Tab:
You have 3 users in the Users table.

The query counted all records in the Users table using the
COUNT function on the Id column. Each row represents one user.
```

**Verification questions:**
- ✅ Does this directly answer my question?
- ✅ Is the answer specific (not vague like "several" or "some")?
- ✅ Does it mention the actual count/value?

#### 3.3.2 SQL Tab

**Purpose:** See the generated SQL query

**Location:** Click **"SQL"** tab button (middle button of three, above response content)

**What you'll see:**
```
Generated SQL

[Copy] ← button in top-right

SELECT COUNT([Id]) AS UserCount
FROM [Users]
```

**Features:**
- **Syntax highlighting**: SQL keywords in emerald color
- **Copy button**: Click to copy SQL to clipboard (confirmation tooltip appears)
- **Max height with scroll**: Long queries show scrollbar

**Verification questions:**
- ✅ Are table names correct? (e.g., `Users` not `User`)
- ✅ Are column names correct? (e.g., `Id` not `ID` or `UserId`)
- ✅ Does the SQL logic match my question?
  - Count query for "how many"
  - WHERE clause for filtered questions
  - JOIN clauses for multi-table questions
- ✅ Is there a GROUP BY for aggregation questions?

**Common SQL patterns to recognize:**

| Question Type | Expected SQL Pattern |
|--------------|---------------------|
| "How many..." | `SELECT COUNT(*)` or `SELECT COUNT(column)` |
| "Show me..." | `SELECT column1, column2, ...` |
| "What are the most recent..." | `ORDER BY date_column DESC LIMIT N` |
| "Total/sum of..." | `SELECT SUM(column)` |
| "Average..." | `SELECT AVG(column)` |
| "Group by..." | `GROUP BY column` |
| "Matching..." | `WHERE column = value` |

#### 3.3.3 Data Tab

**Purpose:** See raw query results in table format

**Location:** Click **"Data"** tab button (right button of three)

**What you'll see:**
- Table with column headers
- Rows of data returned by query
- Row count indicator (e.g., "Showing 3 rows")

**Example:**
```
Query Results

Showing 3 rows

┌────┬─────────────┬──────────────────────┐
│ Id │ Username    │ Email                │
├────┼─────────────┼──────────────────────┤
│ 1  │ john_doe    │ john@example.com     │
│ 2  │ jane_smith  │ jane@example.com     │
│ 3  │ bob_wilson  │ bob@example.com      │
└────┴─────────────┴──────────────────────┘
```

**Features:**
- **Sortable columns**: Click column headers to sort (ascending/descending)
- **Export buttons**: Export data as CSV, JSON, or Excel
- **Scrollable**: Vertical and horizontal scroll for large result sets
- **Row limit**: Default 100 rows (shows "Showing first 100 of 523 rows" if more exist)

**Verification:**
- ✅ This is the **ground truth** - the actual data from your database
- ✅ Compare row count to Insight answer (e.g., "3 users" should show 3 rows)
- ✅ Inspect data values for accuracy (do they make sense?)

**What to look for:**
- Empty table: Query returned no results (check WHERE clauses in SQL tab)
- Unexpected columns: AI misunderstood which columns you wanted
- Wrong data: AI used wrong table or JOIN logic

### 3.4 Chat Input Section

**Location:** Bottom of conversation section (fixed position, always visible)

#### 3.4.1 Helper Text (Above Input)

- **Icon**: Sparkles (cyan)
- **Text**: "Try asking: [contextual suggestions based on database schema]"
- **Purpose**: Provide query ideas based on detected tables

#### 3.4.2 Input Field

- **Visual style**: Rounded corners (rounded-xl), dark background, cyan border when focused
- **Placeholder text**:
  - First message: "Ask a question about your database..."
  - Subsequent messages: "Continue the conversation..."
- **Multi-line support**: Press **Shift+Enter** for new line within question

**Features:**
- **Character counter**: Appears after 100 characters (e.g., "125/500" in top-right of input)
- **Clear button**: "X" button appears when text is entered (top-right of input)
  - **Action**: Click to clear input field

#### 3.4.3 Send Button

**Location:** Right of input field

**Visual states:**

| State | Appearance | Label | Action |
|-------|-----------|-------|--------|
| Enabled | Cyan background, dark text | "Send" | Click or press Enter to submit |
| Disabled | Gray background | "Send" (grayed out) | Input field empty - cannot send |
| Processing | Cyan with spinner | "Processing..." | Query in progress - cannot send new query |

**Keyboard shortcut:**
- **Enter**: Send message (same as clicking Send button)
- **Shift+Enter**: New line (don't send)
- **Ctrl+Enter**: Alternative send (hint shown next to button)

#### 3.4.4 Help Text (Below Input)

- **Text**: "Press Enter to send - Shift+Enter for new line"
- **Additional info** (if retry scenario): "Retry attempt: 2/3"

### 3.5 Example Queries

**Purpose:** Quick start queries to explore database without typing

**Location:** Empty state of message display area (when no messages exist)

**Three default examples:**
1. **"Show me all the tables in my database"** (cyan button)
   - Purpose: Discover database schema
   - Expected answer: List of all table names

2. **"What are the most recent records?"** (emerald button)
   - Purpose: See latest data entries
   - Expected answer: Recent rows from tables with date columns

3. **"How many users do I have?"** (purple button)
   - Purpose: Simple count query
   - Expected answer: Count of users in Users table (if exists)

**Action:** Click any button to populate input field with example query (then click Send or press Enter)

---

## 4. Data Sources

**Purpose:** Discover and select database files for querying (primarily for DBISAM and SQLite)

**Location:** Click **"Data Sources"** in left sidebar (database icon, second menu item)

### 4.1 Tab Navigation

**Two tabs at top of page:**
1. **"Data Scans"** - Scan directories for database files
2. **"Selected Data"** - View and manage selected databases

### 4.2 Data Scans Tab

**Purpose:** Scan file system to discover database files

#### 4.2.1 Scan Form

**Field: Directory Path**
- **Label**: "Directory Path"
- **Placeholder**: "Enter path to scan (e.g., C:\Databases)"
- **Example values**:
  - `C:\IQRetail\Data` (DBISAM)
  - `C:\Databases` (SQLite)
  - `D:\Projects\MyApp\Data`

**Button: Scan Directory**
- **Label**: "Scan Directory" (idle) / "Scanning..." (active)
- **Action**: Click to start scan
- **Wait time**: 2-10 seconds depending on directory size

**Scan Results Table:**

| Column | Description |
|--------|-------------|
| Checkbox | Select database for queries |
| File Path | Full path to database file |
| Type | Database type (DBISAM, SQLite) |
| Size | File size |
| Last Modified | Timestamp |

**Actions:**
- **Select files**: Check checkboxes for databases you want to query
- **Select all**: Checkbox in table header
- **Sort**: Click column headers

#### 4.2.2 Adding Selected Files

- **Button**: "Add Selected to Data Sources"
- **Location**: Bottom of scan results
- **Action**: Click after checking desired files
- **Expected outcome**: Selected files added to "Selected Data" tab

### 4.3 Selected Data Tab

**Purpose:** View and manage databases available for querying

**Display:** Table showing:
- Database name
- Connection type
- Status (Connected/Disconnected)
- Remove button

**Actions:**
- **Remove**: Click "Remove" button to unselect database
- **Test connection**: Click database row to test connectivity

---

## 5. Connection Strings Reference

### 5.1 SQL Server

#### LocalDB (Development/Testing)

**Purpose:** Local development database, no SQL Server installation needed

**Connection String:**
```
Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
```

**Components:**
- `Server=(localdb)\MSSQLLocalDB` - LocalDB instance name (default)
- `Database=ChatDbDev` - Database name (change to your database)
- `Trusted_Connection=True` - Use Windows authentication

**When to use:** Testing on Windows development machine

**Setup steps:**
1. LocalDB comes with Visual Studio or SQL Server Express
2. Verify: `sqllocaldb info` in Command Prompt (should show "MSSQLLocalDB")
3. Create database:
   ```sql
   CREATE DATABASE ChatDbDev;
   ```

#### SQL Server with SQL Authentication

**Connection String:**
```
Server=localhost;Database=ChatDb;User Id=sa;Password=YourPassword123;
```

**Components:**
- `Server=localhost` - Server hostname (change to remote server if needed)
- `Database=ChatDb` - Database name
- `User Id=sa` - Username (use specific user, not 'sa' for production)
- `Password=YourPassword123` - Password (**CHANGE THIS**)

⚠️ **SECURITY WARNING**: Never hardcode passwords in production. Use:
- Windows Authentication (`Trusted_Connection=True`)
- Azure Managed Identity (for Azure SQL)
- Environment variables or secure credential storage

#### Azure SQL Database

**Connection String:**
```
Server=myserver.database.windows.net;Database=ChatDb;User Id=sqladmin;Password=SecurePassword123!;Encrypt=True;
```

**Components:**
- `Server=myserver.database.windows.net` - Azure SQL server name (from Azure Portal)
- `Database=ChatDb` - Database name
- `User Id=sqladmin` - Admin username (created during Azure SQL setup)
- `Password=SecurePassword123!` - Password
- `Encrypt=True` - Required for Azure SQL (enforces SSL)

**Where to find server name:**
1. Azure Portal → SQL databases → Your database
2. Overview blade → Server name (e.g., `myserver.database.windows.net`)

#### SQL Server Advanced Options

**With connection timeout:**
```
Server=localhost;Database=ChatDb;Trusted_Connection=True;Connection Timeout=30;
```

**With Multiple Active Result Sets (recommended for complex queries):**
```
Server=localhost;Database=ChatDb;Trusted_Connection=True;MultipleActiveResultSets=True;
```

**With command timeout:**
```
Server=localhost;Database=ChatDb;Trusted_Connection=True;Command Timeout=120;
```

### 5.2 PostgreSQL

#### Local PostgreSQL

**Connection String:**
```
Host=localhost;Database=ChatDb;Username=postgres;Password=postgres;
```

**Components:**
- `Host=localhost` - Server hostname
- `Database=ChatDb` - Database name
- `Username=postgres` - Username (default superuser)
- `Password=postgres` - Password

**Default port:** 5432 (omitted from string, use `Port=5432` to specify explicitly)

#### Remote PostgreSQL

**Connection String:**
```
Host=db.example.com;Port=5432;Database=ChatDb;Username=dbuser;Password=SecurePass123;
```

**SSL connection (required for many cloud providers):**
```
Host=db.example.com;Database=ChatDb;Username=dbuser;Password=SecurePass123;SSL Mode=Require;
```

#### PostgreSQL Cloud (AWS RDS, Azure, etc.)

**Connection String:**
```
Host=mydb.abc123.us-east-1.rds.amazonaws.com;Database=ChatDb;Username=admin;Password=MyPassword;SSL Mode=Require;
```

### 5.3 MySQL

#### Local MySQL

**Connection String:**
```
Server=localhost;Database=ChatDb;User=root;Password=rootpass;
```

**Components:**
- `Server=localhost` - Server hostname
- `Database=ChatDb` - Database name
- `User=root` - Username
- `Password=rootpass` - Password

**Default port:** 3306 (omitted, use `Port=3306` to specify explicitly)

#### Remote MySQL

**Connection String:**
```
Server=mysql.example.com;Database=ChatDb;User=appuser;Password=SecurePass;
```

#### MySQL with SSL

**Connection String:**
```
Server=mysql.example.com;Database=ChatDb;User=appuser;Password=SecurePass;SSL Mode=Required;
```

### 5.4 SQLite

#### File-based Connection

**Connection String:**
```
Data Source=C:\databases\demo.db;
```

**Components:**
- `Data Source=` - Path to SQLite database file
- File must exist (create with SQLite tools or application will create on first query)

**Alternative paths:**
- Relative path: `Data Source=.\demo.db;` (current directory)
- UNC path: `Data Source=\\server\share\databases\demo.db;`

#### In-Memory SQLite (for testing)

**Connection String:**
```
Data Source=:memory:;
```

**Purpose:** Temporary database, erased when connection closes

### 5.5 DBISAM

#### ODBC Driver Connection

**Basic Connection String:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;
```

**Components:**
- `Driver={DBISAM 4 ODBC Driver}` - ODBC driver name (exact match required, include braces)
- `Database=D:\IQRetail\Data` - Full path to DBISAM database directory

**Important Notes:**
- Path must point to directory containing DBISAM files (*.dat, *.idx, *.blb, etc.)
- Use absolute paths, not relative paths
- Path separator: Use backslash (`\`) on Windows
- Database directory must be accessible with read permissions

#### With Authentication

**Connection String with User/Password:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;User ID=admin;Password=dbpass123;
```

**Components:**
- `User ID=admin` - DBISAM username (if database is password-protected)
- `Password=dbpass123` - DBISAM password

#### Advanced Options

**With Read-Only Mode:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;Read Only=True;
```

**With Custom Timeout:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;Connection Timeout=30;
```

**Network Path (UNC):**
```
Driver={DBISAM 4 ODBC Driver};Database=\\ServerName\ShareName\DatabaseFolder;
```

#### Prerequisites

**1. Install DBISAM ODBC Driver**
   - **Download**: ElevateSoft website (https://www.elevatesoft.com)
   - **Version**: DBISAM 4.x ODBC Driver (32-bit or 64-bit to match your application)
   - **Installation**: Run installer with administrator privileges

**2. Verify Installation**
   - **Windows**: Control Panel → Administrative Tools → ODBC Data Sources (64-bit)
   - **Check**: "Drivers" tab should list "DBISAM 4 ODBC Driver"
   - **Alternative**: Settings page → Database Settings → DBISAM Configuration shows driver status

**3. Database File Requirements**
   - Database directory must contain DBISAM files:
     - `*.dat` - Table data files
     - `*.idx` - Index files
     - `*.blb` - BLOB files (optional, for binary data)
   - Files must not be corrupted
   - Directory must have read permissions (and write if not read-only)

#### Common Use Cases

**Local IQRetail Database:**
```
Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\Data;
```

**Legacy Application Database:**
```
Driver={DBISAM 4 ODBC Driver};Database=C:\Program Files\LegacyApp\Database;
```

**Network Share Database:**
```
Driver={DBISAM 4 ODBC Driver};Database=\\FileServer\SharedDatabases\Production;User ID=dbuser;Password=secure123;
```

#### Troubleshooting

**Error: "Driver not found" or "IM002"**
- **Cause**: DBISAM ODBC driver not installed or wrong architecture (32-bit vs 64-bit)
- **Solution**: Install correct DBISAM ODBC driver matching your application architecture
- **Verify**: Check ODBC Data Sources control panel
- **Check**: Settings → Database Settings → DBISAM Configuration for detection status

**Error: "Invalid database path" or "Database not found"**
- **Cause**: Path doesn't exist or is inaccessible
- **Solution**:
  - Verify path spelling and drive letter
  - Check directory exists: `dir "D:\IQRetail\Data"` in Command Prompt
  - Ensure DBISAM files (*.dat, *.idx) exist in directory
  - Check file permissions

**Error: "File locked" or "Database in use"**
- **Cause**: Another application has exclusive lock on database files
- **Solution**:
  - Close other applications accessing the database
  - Check Task Manager for lingering processes
  - Restart computer if files remain locked

**Error: "Authentication failed"**
- **Cause**: Incorrect username/password for password-protected database
- **Solution**: Verify credentials with database administrator
- **Note**: Not all DBISAM databases require authentication

**Connection succeeds but queries fail:**
- **Cause**: Database files corrupted or incompatible DBISAM version
- **Solution**:
  - Run DBISAM repair utility (if available)
  - Verify DBISAM version compatibility (4.x required)
  - Check database file integrity

**Performance issues:**
- **Cause**: Network latency (for UNC paths) or large database size
- **Solution**:
  - Use local paths instead of network shares when possible
  - Increase connection/command timeouts
  - Consider copying database locally for better performance

#### Testing Your Connection

**Using Settings Page:**
1. Navigate to Settings → Database Settings → DBISAM Configuration
2. Enter connection string in "Connection String" field
3. Click "Test Connection" button
4. Review results:
   - **Success**: Green panel shows database name and table count
   - **Failure**: Red panel shows specific error and troubleshooting steps

**Using Chat Interface:**
1. Navigate to Chat page
2. Select "DBISAM" from Database Provider dropdown
3. Enter connection string in Connection String field
4. Ask a simple question: "List all tables"
5. Verify response shows your database tables

#### Setup Wizard (Optional)

For guided setup, use the DBISAM Setup Wizard:
1. Navigate to Settings → Database Settings
2. Look for "DBISAM Setup Wizard" or wizard launch button
3. Follow 5-step wizard:
   - **Step 1**: Driver check (verifies ODBC driver installed)
   - **Step 2**: Connection configuration (enter database path)
   - **Step 3**: Test connection (validates connectivity)
   - **Step 4**: Schema scan (extracts table/column metadata)
   - **Step 5**: Complete (saves configuration)

See [Section 2.2: DBISAM Configuration](#dbisam-configuration) for detailed wizard instructions.

### 5.6 Connection String Anatomy

**Generic Structure:**
```
Component1=Value1;Component2=Value2;Component3=Value3;
```

**Common Components:**

| Component | Purpose | Example |
|-----------|---------|---------|
| `Server` / `Host` | Database server hostname/IP | `localhost`, `192.168.1.100`, `db.example.com` |
| `Database` | Database name | `ChatDb`, `MyApplication` |
| `User` / `User Id` / `Username` | Authentication username | `sa`, `admin`, `dbuser` |
| `Password` | Authentication password | `SecurePass123` |
| `Port` | Server port (if non-default) | `5432`, `3306`, `1433` |
| `Trusted_Connection` | Windows authentication (SQL Server) | `True` / `False` |
| `Encrypt` | Enforce SSL/TLS | `True` / `False` |
| `SSL Mode` | SSL requirement level | `Require`, `Prefer`, `Disable` |
| `Connection Timeout` | Seconds before connection fails | `30`, `60` |
| `Command Timeout` | Seconds before query fails | `120`, `300` |

### 5.7 Security Best Practices

⚠️ **NEVER hardcode credentials in production code**

**Recommended approaches:**

**1. Environment Variables**
```bash
# Set in terminal/system environment
export DB_CONNECTION_STRING="Server=localhost;Database=ChatDb;..."

# Reference in appsettings.json:
"ConnectionStrings": {
  "DefaultConnection": "%DB_CONNECTION_STRING%"
}
```

**2. Azure Key Vault (for Azure deployments)**
```json
"ConnectionStrings": {
  "DefaultConnection": "@Microsoft.KeyVault(SecretUri=https://myvault.vault.azure.net/secrets/DbConnectionString)"
}
```

**3. User Secrets (for development)**
```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;..."
```

**4. Configuration Files (excluded from version control)**
- Add `appsettings.Production.json` to `.gitignore`
- Store sensitive configs here, never commit

**Testing connection strings safely:**
- Use LocalDB or SQLite for testing (no credentials needed)
- Create dedicated test users with minimal permissions
- Use read-only accounts for production queries

---

## 6. Verifying LLM Answers

**Critical Question:** How do you know the AI is giving you correct information?

**Three-Level Verification Approach:**

### 6.1 Level 1: Syntax Validation (Does SQL look right?)

**What to check:**
- ✅ Table names match your schema (e.g., `Users` not `Customer` if table is named `Users`)
- ✅ Column names are correct (e.g., `EmailAddress` not `Email` if column is named `EmailAddress`)
- ✅ JOIN syntax is proper (e.g., `INNER JOIN Orders ON Users.Id = Orders.UserId`)
- ✅ WHERE clauses make sense (e.g., filtering on date column for "recent" queries)

**How to verify:**
1. Click **"SQL"** tab in bot response
2. Review generated SQL query
3. Compare to your database schema (table/column names)

**Common errors to spot:**
- ❌ Wrong table name (AI guessed `User` instead of `Users`)
- ❌ Wrong column name (AI used `ID` instead of `Id`)
- ❌ Missing JOIN (query needs data from multiple tables but AI only queried one)
- ❌ Wrong JOIN type (INNER JOIN when should be LEFT JOIN)

**Example:**
```sql
-- CORRECT SQL (table name is "Users", column is "Id")
SELECT COUNT(Id) FROM Users

-- WRONG SQL (AI guessed table name)
SELECT COUNT(ID) FROM User
```

### 6.2 Level 2: Result Validation (Are results correct?)

**What to check:**
- ✅ AI result matches manually executed SQL
- ✅ Row counts are accurate
- ✅ Data values are correct (not hallucinated)

**How to verify:**

**Method 1: Manual Verification Panel (Recommended)**

📍 **Location:** Right sidebar on Chat page (may need to scroll)

**Steps:**
1. Locate **"Manual Verification"** panel
2. Find relevant sample query card (e.g., "Count users", "List tables")
3. Click **"Run verification"** button (green button at bottom of card)
4. Wait 30-60 seconds for verification to complete
5. Check status indicator:
   - ✅ **"Matches manual result"** (green with checkmark) → AI is correct
   - ⚠️ **"Mismatch"** (amber with warning icon) → AI answer differs from manual query
   - ❌ **"Error"** (red) → Verification failed (see error message)

**Verification panel shows:**
- **Manual SQL**: Trusted SQL query written by developers
- **Manual Result Preview**: Table showing manual query results
- **LLM Result**: AI's answer to same question
- **Comparison**: Automated match/mismatch detection

**What "Matches manual result" means:**
- AI generated SQL is functionally equivalent to manual SQL
- Result row count matches
- Data values match (row by row comparison)

**If mismatch detected:**
- Review both queries (Manual SQL vs AI's SQL in chat)
- Check for differences in WHERE clauses, JOINs, aggregations
- AI may have misunderstood the question (rephrase and retry)

**Method 2: Manual SQL Execution**

If no sample query exists for your question:

1. Copy SQL from **"SQL"** tab in chat response
2. Open database tool (SQL Server Management Studio, pgAdmin, MySQL Workbench, etc.)
3. Execute the SQL query manually
4. Compare results to **"Data"** tab in chat response
5. Verify row count and data values match

**Example verification:**
```
Question: "How many users do I have?"

AI Response (Insight tab): "You have 3 users"
AI Response (SQL tab): SELECT COUNT(Id) FROM Users
AI Response (Data tab): Table showing "UserCount: 3"

Manual verification:
1. Copy SQL: SELECT COUNT(Id) FROM Users
2. Execute in SQL Server Management Studio
3. Result: 3
4. ✅ VERIFIED: AI answer is correct
```

### 6.3 Level 3: Answer Relevance (Does it answer the question?)

**What to check:**
- ✅ Insight provides direct answer (not just showing SQL or data)
- ✅ Answer format matches question type
- ✅ Answer is specific (not vague)

**Question-Answer Format Matrix:**

| Question Type | Expected Answer Format | Example |
|--------------|----------------------|---------|
| "How many..." | Specific count + unit | "You have **3 users**" ✅ (not "There are some users" ❌) |
| "What is the total..." | Specific sum + unit | "Total sales: **$45,231.50**" ✅ |
| "What are the most recent..." | List with dates | "5 most recent orders: [list with dates]" ✅ |
| "Show me..." | List or table | "Here are the users: [list]" ✅ |
| "Who is..." | Name(s) | "John Doe is the top seller" ✅ |
| "When was..." | Date/timestamp | "Last order: **2025-09-15 14:30:00**" ✅ |

**Relevance checklist:**
- ✅ Answer directly addresses the question asked
- ✅ Answer provides specific values (numbers, names, dates)
- ✅ Answer is in natural language (not just SQL or raw data)
- ✅ Answer units are clear (e.g., "3 users" not just "3")

**Examples of good vs bad answers:**

**Question:** "How many users do I have?"

| Answer | Quality | Reason |
|--------|---------|--------|
| "You have 3 users in the Users table." | ✅ Excellent | Direct, specific, contextual |
| "3" | ⚠️ Acceptable | Correct but lacks context |
| "The COUNT function returned a result." | ❌ Poor | Doesn't answer question |
| "Here's the SQL: SELECT COUNT(*) FROM Users" | ❌ Poor | Shows SQL but no answer |

**Question:** "What are the most recent orders?"

| Answer | Quality | Reason |
|--------|---------|--------|
| "The 5 most recent orders are: Order #4523 (2025-09-15), Order #4522 (2025-09-14), ..." | ✅ Excellent | Lists orders with dates |
| "Order #4523, Order #4522, Order #4521" | ⚠️ Acceptable | Lists orders but no dates |
| "There are orders in the database." | ❌ Poor | Vague, not helpful |

### 6.4 Common Verification Scenarios

#### Scenario 1: Count Queries

**Question:** "How many active users?"

**Verification steps:**
1. **Insight tab**: Should say "You have X active users"
2. **SQL tab**: Check for `WHERE Active = 1` or equivalent filter
3. **Data tab**: Verify count matches Insight (e.g., table shows `ActiveUserCount: 7`)
4. **Manual Verification Panel**: Run "Count active users" verification (if available)

**Red flags:**
- ❌ Insight says "7 users" but SQL has no WHERE clause (counted all users, not just active)
- ❌ Data tab shows different count than Insight

#### Scenario 2: Aggregation Queries

**Question:** "What's the total sales for 2024?"

**Verification steps:**
1. **Insight tab**: Should say "Total sales for 2024: $X"
2. **SQL tab**: Check for:
   - `SUM(SalesAmount)` or similar
   - `WHERE Year = 2024` or `WHERE OrderDate >= '2024-01-01' AND OrderDate < '2025-01-01'`
3. **Data tab**: Verify sum value matches Insight
4. **Manual verification**: Execute SQL manually in database tool

**Red flags:**
- ❌ SQL missing date filter (summed all years, not just 2024)
- ❌ SQL used wrong column (e.g., `Quantity` instead of `SalesAmount`)

#### Scenario 3: Join Queries

**Question:** "Show me users and their order counts"

**Verification steps:**
1. **Insight tab**: Should list users with counts
2. **SQL tab**: Check for:
   - `JOIN` between Users and Orders tables
   - `GROUP BY` on user columns
   - `COUNT(Orders.Id)` or similar
3. **Data tab**: Verify each user has correct order count
4. **Sample check**: Pick one user, manually count their orders

**Red flags:**
- ❌ Missing JOIN (only shows users without order counts)
- ❌ Wrong JOIN type (INNER JOIN misses users with zero orders; should be LEFT JOIN)
- ❌ Missing GROUP BY (shows duplicate user rows)

### 6.5 Verification Best Practices

💡 **Tips for reliable verification:**

**1. Always verify critical queries**
- Financial calculations (totals, averages)
- Counts for reports or dashboards
- Data exports for business decisions

**2. Spot-check non-critical queries**
- Exploratory queries (browsing data)
- Schema discovery (listing tables/columns)

**3. Use Manual Verification Panel first**
- Automated verification is faster than manual SQL execution
- Panel shows side-by-side comparison
- Green checkmark = high confidence

**4. Build trust gradually**
- Verify first 10-20 queries thoroughly
- As AI learns your schema, verification frequency can decrease
- Always verify after schema changes

**5. Provide feedback when wrong**
- If AI is consistently wrong about a table/column, rephrase questions to include exact names
- Example: Instead of "users", say "records in the Users table"

**6. Understand AI limitations**
- AI cannot access data it hasn't queried (it's not psychic)
- AI may guess table/column names if similar to common patterns
- AI may misinterpret ambiguous questions (be specific)

---

## 7. Troubleshooting

**Purpose:** Diagnose and resolve common issues

**Strategy:** Find your symptom → Follow diagnostic steps → Apply fix

### 7.1 Connection Problems

#### 7.1.1 Ollama Connection Issues

**Symptom:** Settings → Ollama → Test Connection shows "✗ Disconnected" (red)

**Diagnostic steps:**

1. **Verify Ollama is installed**
   ```bash
   ollama --version
   ```
   - **Expected output**: `ollama version 0.x.x`
   - **If error**: Ollama not installed → Download from https://ollama.ai

2. **Check Ollama service status**
   ```bash
   ollama list
   ```
   - **Expected output**: List of installed models
   - **If error "connection refused"**: Ollama service not running → Continue to step 3

3. **Start Ollama service**

   **Option A: Use Chat2DB's Start button**
   - Settings → Ollama Configuration → Click "Start Ollama" button (cyan)
   - Wait 10 seconds
   - Click "Test Connection" again

   **Option B: Manual start (Command Prompt)**
   ```bash
   ollama serve
   ```
   - Leave terminal open (Ollama runs in foreground)
   - In Chat2DB, click "Test Connection"

4. **Verify Ollama port**
   - **Default port**: 11434
   - **Check if port is in use**:
     ```bash
     netstat -ano | findstr :11434
     ```
   - **Expected output**: Shows `LISTENING` on port 11434
   - **If no output**: Ollama not running → Return to step 3
   - **If different port**: Update Settings → Base URL to match

5. **Test Ollama manually**
   ```bash
   curl http://localhost:11434/api/tags
   ```
   - **Expected output**: JSON list of models
   - **If error**: Firewall blocking port → Check Windows Firewall settings

**Common fixes:**

| Problem | Fix |
|---------|-----|
| Ollama not installed | Download from https://ollama.ai |
| Service not running | Run `ollama serve` or click "Start Ollama" in Settings |
| Wrong port configured | Settings → Base URL → Change to `http://localhost:11434` |
| Firewall blocking | Windows Firewall → Allow Ollama (port 11434) |
| Model not downloaded | Run `ollama pull llama3.1:8b` |

#### 7.1.2 Database Connection Issues

**Symptom:** Chat → Connection Panel → Test Connection shows red error message

**Diagnostic steps by database type:**

**SQL Server:**

1. **Verify connection string format**
   ```
   Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
   ```
   - Check for typos in `Server`, `Database` values
   - Verify semicolons separate components

2. **Check database exists**
   ```bash
   # SQL Server Management Studio (SSMS):
   # Connect to (localdb)\MSSQLLocalDB
   # Check if database "ChatDbDev" exists in Object Explorer
   ```
   - **If database doesn't exist**: Create it:
     ```sql
     CREATE DATABASE ChatDbDev;
     ```

3. **Verify LocalDB is running**
   ```bash
   sqllocaldb info
   ```
   - **Expected output**: `MSSQLLocalDB` listed
   - **If not listed**: LocalDB not installed → Install SQL Server Express

4. **Test connection manually**
   ```bash
   sqlcmd -S "(localdb)\MSSQLLocalDB" -d ChatDbDev -Q "SELECT 1"
   ```
   - **Expected output**: Returns `1`
   - **If error**: Database connection issue → Check error message details

**PostgreSQL:**

1. **Verify connection string format**
   ```
   Host=localhost;Database=ChatDb;Username=postgres;Password=postgres;
   ```

2. **Check PostgreSQL service is running**
   - Windows: Services → PostgreSQL → Status should be "Running"
   - **If stopped**: Right-click → Start

3. **Verify port (default 5432)**
   ```bash
   netstat -ano | findstr :5432
   ```
   - **Expected output**: Shows `LISTENING` on port 5432

4. **Test connection manually**
   ```bash
   psql -h localhost -U postgres -d ChatDb -c "SELECT 1"
   ```
   - **If error "password authentication failed"**: Check password in connection string

**MySQL:**

1. **Verify connection string format**
   ```
   Server=localhost;Database=ChatDb;User=root;Password=rootpass;
   ```

2. **Check MySQL service is running**
   - Windows: Services → MySQL → Status should be "Running"

3. **Test connection manually**
   ```bash
   mysql -h localhost -u root -p -D ChatDb -e "SELECT 1"
   ```
   - Enter password when prompted

**SQLite:**

1. **Verify file path exists**
   ```
   Data Source=C:\databases\demo.db;
   ```
   - Check that `C:\databases\` directory exists
   - SQLite will create file if it doesn't exist (unlike other databases)

2. **Test file permissions**
   - Ensure user has read/write access to directory and file

**Common database connection errors:**

| Error Message | Cause | Fix |
|--------------|-------|-----|
| "Cannot open database" | Database doesn't exist | Create database in SSMS/pgAdmin/MySQL Workbench |
| "Login failed for user" | Wrong username/password | Verify credentials in connection string |
| "Connection timeout" | Server not running or wrong hostname | Check service status, verify server name |
| "Invalid connection string" | Syntax error in connection string | Check format against examples in Section 5 |

### 7.2 Slow/Timeout Queries

**Symptom:** Chat processing indicator shows 30+ seconds, or yellow timeout warning appears

**Expected vs Found:**

| Query Type | Expected Time | If Slower | Possible Cause |
|-----------|--------------|-----------|----------------|
| First query after Ollama start | 60-90s | 120s+ | Ollama loading model (normal), or low RAM |
| Simple count | 30-50s | 90s+ | Complex schema, or Ollama model too large |
| Join query | 50-80s | 120s+ | Many tables/columns, or complex question |

**Diagnostic steps:**

1. **Check system resources**
   - **Task Manager** → Performance tab
   - **RAM usage**: If >90%, Ollama may be swapping to disk (very slow)
   - **CPU usage**: If >90%, system is overloaded
   - **Fix**: Close other applications, or upgrade RAM to 16GB

2. **Check service health**
   - Chat page → Click health status button (top-right, 3 dots)
   - **If any service shows amber/red**: Fix that service first (see [Section 7.1](#71-connection-problems))

3. **Simplify query**
   - **Instead of**: "Show me all data from all tables with totals and averages"
   - **Try**: "Show me the Users table" (one table at a time)
   - **Instead of**: "Complex join across 5 tables"
   - **Try**: "Count records in Orders table" (single table query)

4. **Switch to faster model (if using Ollama)**
   - Settings → Ollama Configuration → Model dropdown
   - **Current model**: `llama3.1:8b` or `codellama:13b`
   - **Try**: `sqlcoder:latest` (faster, less explanation)
   - Save settings, return to Chat, retry query

5. **Cancel and retry**
   - If query exceeds 120 seconds, click **"Cancel"** button (appears in yellow warning box)
   - Rephrase question to be more specific
   - Example: Instead of "recent records", say "orders from last 7 days"

**Prevention tips:**
- Warm up Ollama with simple query first ("Hello" or "Show me tables")
- Ask specific questions (name tables and columns)
- Break complex queries into multiple simple queries

### 7.3 Wrong Answers

**Symptom:** AI provides answer, but verification shows mismatch or answer seems incorrect

**Diagnostic workflow:**

```
1. Is the SQL correct?
   ├─ YES → Continue to step 2
   └─ NO → Problem: AI misunderstood schema
           Fix: See 7.3.1 Schema Misunderstanding

2. Do results match manual query?
   ├─ YES → Continue to step 3
   └─ NO → Problem: AI used wrong SQL logic
           Fix: See 7.3.2 Wrong SQL Logic

3. Is the answer relevant to question?
   ├─ YES → Answer is correct!
   └─ NO → Problem: AI misunderstood question
           Fix: See 7.3.3 Question Misinterpretation
```

#### 7.3.1 Schema Misunderstanding

**Symptom:** SQL tab shows wrong table names or column names

**Example:**
```
Question: "How many users?"
Generated SQL: SELECT COUNT(*) FROM User
Error: Invalid object name 'User'
Actual table name: Users (plural)
```

**Fixes:**

**Fix 1: Be specific in questions**
- **Instead of**: "users"
- **Say**: "records in the Users table"
- **Instead of**: "email"
- **Say**: "EmailAddress column"

**Fix 2: Provide schema context in question**
- **Example**: "In the Users table (with columns Id, Username, Email), how many records?"

**Fix 3: Check Data Sources**
- Chat page → Data Sources tab
- Verify correct database is selected
- Verify schema metadata is up to date

#### 7.3.2 Wrong SQL Logic

**Symptom:** SQL syntax is correct, but logic doesn't match question

**Example:**
```
Question: "How many ACTIVE users?"
Generated SQL: SELECT COUNT(*) FROM Users
Problem: Missing WHERE Active = 1 clause
Result: Counted all users (active + inactive)
```

**Fixes:**

**Fix 1: Add constraints to question**
- **Instead of**: "How many users?"
- **Say**: "How many users where Active is true?"
- **Instead of**: "Total sales"
- **Say**: "Total sales for 2024 where Status is 'Completed'"

**Fix 2: Verify SQL in SQL tab**
- Click "SQL" tab in response
- Check for WHERE, JOIN, GROUP BY clauses
- If missing expected clause, click input field and add clarification:
  - "Actually, I meant active users only"
  - AI will generate new query with correction

**Fix 3: Use Manual Verification Panel**
- Right sidebar → Manual Verification
- Run verification to see manual SQL vs AI SQL
- Compare WHERE clauses and logic

#### 7.3.3 Question Misinterpretation

**Symptom:** AI answered a different question than you asked

**Example:**
```
Question: "Who is the top seller?" (expecting: person with most sales)
AI Answer: "The best-selling product is Widget A" (answered: top product)
Problem: AI misunderstood "seller" as "product"
```

**Fixes:**

**Fix 1: Rephrase question**
- **Instead of**: "Who is the top seller?"
- **Say**: "Which salesperson has the highest total sales?"
- **Instead of**: "Recent records"
- **Say**: "Records created in the last 7 days"

**Fix 2: Provide examples**
- "Show me users, for example John Doe and Jane Smith"
- "Find large orders (over $1000)"

**Fix 3: Use follow-up questions**
- After initial response, clarify in next message:
  - "I meant the top salesperson, not the top product"
  - AI will generate new query based on clarification

### 7.4 UI Issues

#### 7.4.1 Chat Input Not Working

**Symptom:** Cannot type in chat input field, or Send button is disabled

**Diagnostic steps:**

1. **Check if query is in progress**
   - Look for processing indicator (top-right of conversation section)
   - **If processing**: Wait for current query to complete
   - **If stuck**: Refresh page (Ctrl+R or F5)

2. **Verify database connection**
   - Top of chat page, connection panel
   - **If red error message**: Fix connection (see [7.1.2](#712-database-connection-issues))
   - **If no connection string**: Enter connection string, test connection

3. **Check AI provider settings**
   - Settings → AI Provider Settings
   - **If no provider selected**: Select Ollama, OpenAI, or Azure
   - **If provider status is "Disconnected"**: Test connection, fix errors

4. **Clear browser cache**
   - Press F12 (developer tools)
   - Right-click Refresh button → Empty Cache and Hard Reload
   - Close F12, try again

#### 7.4.2 Blank Screen or Missing UI Elements

**Symptom:** Page loads but UI is missing or blank

**Diagnostic steps:**

1. **Check browser console for errors**
   - Press F12 (developer tools)
   - Click "Console" tab
   - **If red error messages**: See error text (common: "Failed to fetch" = backend not running)

2. **Verify backend API is running**
   - Check terminal where you ran `dotnet run --project src/DatabaseChatApp.Api`
   - **Expected**: "Now listening on: http://localhost:5176"
   - **If not running**: Start backend (see [Quick Start Step 1](#quick-start-checklist-))

3. **Verify correct URL**
   - Browser address bar should show: `http://localhost:5176`
   - **If different port**: Update URL to match backend port

4. **Try different browser**
   - Test in Chrome, Edge, or Firefox
   - If works in one browser but not another: Clear cache/cookies in problem browser

#### 7.4.3 Health Status Shows Red Dots

**Symptom:** Service status button shows red dots, or "Service alerts" message

**Location:** Top-right of conversation section, click to expand health panel

**Diagnostic by service:**

**API Server (Red Dot):**
- **Meaning**: Backend API is not responding
- **Check**: Terminal where backend is running
- **Fix**: Restart backend (`dotnet run --project src/DatabaseChatApp.Api`)

**Database (Red Dot):**
- **Meaning**: Cannot connect to database
- **Check**: Connection string in connection panel
- **Fix**: Test connection (see [7.1.2](#712-database-connection-issues))

**Ollama AI (Red Dot):**
- **Meaning**: Ollama service is not running
- **Check**: Settings → Ollama → Connection Status
- **Fix**: Click "Start Ollama" or run `ollama serve` in terminal (see [7.1.1](#711-ollama-connection-issues))

**Action:** Click "Refresh status" button in health panel after fixing to verify green dots

### 7.5 Configuration Errors

#### 7.5.1 Settings Not Saving

**Symptom:** Click "Save Settings" but next time you visit, settings are lost

**Diagnostic steps:**

1. **Check for error message**
   - After clicking "Save Settings", look for message
   - **If red error message**: See error text (common: "Failed to save settings")

2. **Check browser console**
   - Press F12 → Console tab
   - Click "Save Settings" button again
   - **If red error "POST http://localhost:5176/api/settings 500"**: Backend error

3. **Check backend logs**
   - Terminal where backend is running
   - Look for error messages after clicking Save
   - **Common error**: "Failed to write to appsettings.json" = File permissions issue

4. **Verify file permissions**
   - Navigate to: `src/DatabaseChatApp.Api/appsettings.json`
   - Right-click → Properties → Security tab
   - **Ensure**: Your user has "Write" permission

5. **Try manual configuration (workaround)**
   - Open `src/DatabaseChatApp.Api/appsettings.json` in text editor
   - Edit configuration directly:
     ```json
     {
       "Ollama": {
         "BaseUrl": "http://localhost:11434",
         "Model": "llama3.1:8b"
       }
     }
     ```
   - Save file
   - Restart backend

#### 7.5.2 Wrong AI Provider Used

**Symptom:** Chat responses come from unexpected AI provider (e.g., OpenAI instead of Ollama)

**Diagnostic:**

1. **Check appsettings.json**
   - Open `src/DatabaseChatApp.Api/appsettings.json`
   - Find `"Chat"` section:
     ```json
     "Chat": {
       "Provider": "Ollama"
     }
     ```
   - **Verify**: Provider matches what you configured in Settings

2. **Check Settings UI**
   - Settings → AI Provider Settings
   - **Expected**: Selected provider button is cyan (active)
   - **If wrong provider is cyan**: Click correct provider button, save settings

3. **Restart backend after settings change**
   - Ctrl+C in terminal (stop backend)
   - `dotnet run --project src/DatabaseChatApp.Api` (start backend)
   - Settings changes may require restart

### 7.6 Diagnostic Tools

#### 7.6.1 Browser Developer Console

**Purpose:** View technical errors, network requests, and JavaScript logs

**How to access:**
- Press **F12** (all browsers)
- Or: Right-click page → "Inspect" → "Console" tab

**What to look for:**

**Red error messages:**
```
Failed to fetch: net::ERR_CONNECTION_REFUSED
```
- **Meaning**: Backend API is not running
- **Fix**: Start backend (`dotnet run --project src/DatabaseChatApp.Api`)

```
POST http://localhost:5176/api/chat 500 (Internal Server Error)
```
- **Meaning**: Backend crashed on this request
- **Fix**: Check backend terminal for stack trace

**Network requests:**
1. Click "Network" tab (next to Console)
2. Refresh page or trigger action (e.g., send chat message)
3. Look for red entries (failed requests)
4. Click failed request → "Response" tab to see error details

#### 7.6.2 Backend Logs (Terminal Output)

**Purpose:** View server-side errors and request logs

**How to access:** Look at terminal where you ran `dotnet run --project src/DatabaseChatApp.Api`

**What to look for:**

**Request logs (informational):**
```
info: Microsoft.AspNetCore.Hosting.Diagnostics[1]
      Request starting HTTP/1.1 POST http://localhost:5176/api/chat
```
- **Meaning**: API received chat request (normal)

**Error logs (problems):**
```
fail: DatabaseChatApp.Api.Controllers.ChatController[0]
      Chat request failed.
      System.InvalidOperationException: No AI provider configured
```
- **Meaning**: Settings issue (no AI provider configured)
- **Fix**: Configure AI provider in Settings

**Performance logs:**
```
info: System.Net.Http.HttpClient.Default.LogicalHandler[100]
      Start processing HTTP request POST http://localhost:11434/api/generate
info: System.Net.Http.HttpClient.Default.ClientHandler[101]
      Received HTTP response headers after 34783.4782ms - 200
```
- **Meaning**: Ollama request took 34.7 seconds (normal)

#### 7.6.3 Health Check Endpoint

**Purpose:** Programmatically check API health

**How to access:**
```bash
curl http://localhost:5176/health
```

**Expected output:**
```
Healthy
```

**If error:**
- Backend not running → Start backend
- Wrong port → Check backend terminal for actual port

---

## 8. Tips & Best Practices

### 8.1 Writing Better Questions

**Principle:** Specific questions → Better SQL → Accurate answers

#### 8.1.1 Be Specific About Tables

❌ **Vague:**
```
"Show me data"
```

✅ **Specific:**
```
"Show me all columns from the Users table"
```

**Why:** AI doesn't know which table you want. Naming the table eliminates guessing.

---

❌ **Vague:**
```
"How many records?"
```

✅ **Specific:**
```
"How many records are in the Orders table?"
```

**Why:** Without table name, AI must guess which table you mean.

#### 8.1.2 Include Filters in Questions

❌ **Ambiguous:**
```
"Show me users"
```

✅ **With Filter:**
```
"Show me users where Active is true"
```
```
"Show me users created in the last 30 days"
```
```
"Show me users from the Sales department"
```

**Why:** Filters reduce result size and make SQL faster. AI includes WHERE clause when you specify conditions.

#### 8.1.3 Specify Time Ranges

❌ **Vague:**
```
"Recent orders"
```

✅ **Specific:**
```
"Orders from the last 7 days"
```
```
"Orders placed in September 2024"
```
```
"Orders since January 1, 2024"
```

**Why:** "Recent" is subjective. AI might interpret as 1 day, 1 week, or 1 month. Be explicit.

#### 8.1.4 Name Columns You Want

❌ **Generic:**
```
"Show me user info"
```

✅ **Column-Specific:**
```
"Show me Username, Email, and CreatedDate from the Users table"
```

**Why:** AI selects all columns if you don't specify. Smaller result sets are faster.

#### 8.1.5 Use Examples in Questions

❌ **Abstract:**
```
"Find anomalies in orders"
```

✅ **With Examples:**
```
"Find orders where Quantity > 100 or TotalAmount < 0"
```

**Why:** "Anomalies" is subjective. Examples make expectations concrete.

#### 8.1.6 Avoid Ambiguous Terms

| Ambiguous Term | Problem | Better Alternative |
|---------------|---------|-------------------|
| "Recent" | How recent? Last day? Week? Month? | "In the last 7 days" |
| "Large" | How large? > 100? > 1000? | "Where Amount > 500" |
| "Users" | Table name or generic term? | "Records in the Users table" |
| "Total" | Sum? Count? Average? | "Sum of SalesAmount" |
| "Best" | By what metric? | "Highest sales", "Most orders" |

### 8.2 Performance Optimization

#### 8.2.1 Warm Up Ollama

**Problem:** First query after starting Ollama takes 60-90 seconds (model loading)

**Solution:**
```
1. Start Ollama (Settings → Click "Start Ollama")
2. Send simple test query: "Hello"
3. Wait 60 seconds for response
4. Now send real queries (will be faster: 30-50 seconds)
```

**Why:** Ollama loads model into RAM on first query. Subsequent queries use cached model.

#### 8.2.2 Use Faster Ollama Models

**Performance comparison:**

| Model | Speed | Explanation Quality | Best For |
|-------|-------|-------------------|----------|
| `sqlcoder:latest` | ⚡⚡⚡ Fastest (20-30s) | ⭐⭐ Basic | Quick queries, experts who can read SQL |
| `llama3.1:8b` | ⚡⚡ Medium (30-50s) | ⭐⭐⭐ Good | Balanced (recommended) |
| `codellama:13b` | ⚡ Slow (50-80s) | ⭐⭐⭐ Detailed | Complex queries, need detailed explanations |

**How to switch:**
1. Settings → AI Provider Settings → Ollama
2. Model dropdown → Select faster model
3. Click "Save Settings"
4. Return to Chat, retry query

#### 8.2.3 Monitor Service Health

**Before critical queries:**
```
1. Chat page → Click health status button (top-right, 3 dots)
2. Verify all services show green dots
3. If any red/amber: Fix service first (see Troubleshooting)
4. Click "Refresh status" to verify
5. Proceed with query
```

**Why:** Red/amber services cause errors or slow responses. Checking first prevents wasted time.

#### 8.2.4 Break Complex Queries into Simple Steps

❌ **Complex (one query):**
```
"Show me total sales by region for 2024, grouped by month, with year-over-year comparison and top 3 products per region"
```
- **Problem**: Takes 90+ seconds, complex SQL, hard to verify

✅ **Simple (multiple queries):**
```
Query 1: "Show me total sales by region for 2024"
Query 2: "Show me monthly sales totals for 2024"
Query 3: "Show me top 3 products by region"
```
- **Benefit**: Each query takes 30-40 seconds, easy to verify, can be combined in spreadsheet

**Why:** Simpler queries → Faster responses → Easier verification

#### 8.2.5 Connection String Optimization

**For SQL Server, add:**
```
MultipleActiveResultSets=True;
```

**Full connection string:**
```
Server=localhost;Database=ChatDb;Trusted_Connection=True;MultipleActiveResultSets=True;
```

**Why:** Allows concurrent queries, improves performance for complex operations.

**For long-running queries, add:**
```
Command Timeout=120;
```

**Why:** Default timeout is 30 seconds. Complex queries may need more time.

### 8.3 Security Best Practices

#### 8.3.1 Never Commit Credentials

⚠️ **DANGER:** Hardcoded passwords in code or config files committed to git

**What to avoid:**
```json
// ❌ BAD: appsettings.json (committed to git)
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=prod-db;User=sa;Password=SuperSecret123!;"
  }
}
```

**Better approaches:**

**Option 1: Environment Variables**
```json
// appsettings.json (safe to commit)
{
  "ConnectionStrings": {
    "DefaultConnection": "%DB_CONNECTION_STRING%"
  }
}
```

```bash
# Set in terminal or system environment
export DB_CONNECTION_STRING="Server=prod-db;User=sa;Password=SuperSecret123!;"
```

**Option 2: User Secrets (development only)**
```bash
cd src/DatabaseChatApp.Api
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=...;Password=...;"
```

**Option 3: Separate config file (excluded from git)**
```json
// appsettings.Production.json (in .gitignore)
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=...;Password=...;"
  }
}
```

#### 8.3.2 Use Read-Only Database Accounts

**For Chat2DB in production:**

❌ **BAD:** Using `sa` (sysadmin) account
```
Server=prod-db;User=sa;Password=...;
```

✅ **GOOD:** Using read-only account
```
Server=prod-db;User=chat_readonly;Password=...;
```

**How to create read-only user (SQL Server):**
```sql
CREATE LOGIN chat_readonly WITH PASSWORD = 'SecurePassword123!';
CREATE USER chat_readonly FOR LOGIN chat_readonly;

-- Grant read-only access to specific database
USE ChatDb;
EXEC sp_addrolemember 'db_datareader', 'chat_readonly';
```

**Why:** If AI generates incorrect/dangerous SQL, read-only account cannot modify data.

#### 8.3.3 Validate Connection Strings Before Saving

**Steps:**
1. Paste connection string into Chat2DB
2. Click "Test Connection" (verify success)
3. Only after green success message → Click "Save Settings"

**Why:** Prevents saving invalid credentials that lock out application.

#### 8.3.4 Rotate API Keys Regularly

**For OpenAI/Azure:**
- Generate new API key every 90 days
- Update in Settings
- Revoke old key in OpenAI/Azure portal

**Why:** Reduces risk if key is compromised.

### 8.4 Workflow Efficiency

#### 8.4.1 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| **Enter** | Send chat message |
| **Shift+Enter** | New line in input (don't send) |
| **Ctrl+Enter** | Alternative send |
| **Ctrl+R** / **F5** | Refresh page |
| **F12** | Open browser developer console |

#### 8.4.2 Browser Bookmarks

**Recommended bookmarks:**
- Chat: `http://localhost:5176/chat`
- Settings: `http://localhost:5176/settings`
- Data Sources: `http://localhost:5176/data-sources`

**Why:** Skip navigation clicks, go directly to page you need.

#### 8.4.3 Reuse Example Queries

**When to use:**
- First time using Chat2DB (learn query patterns)
- Testing new database connection
- Exploring unfamiliar schema

**How:**
1. Chat page → Scroll to "Ready to explore your data?" section
2. Click example query button (e.g., "Show me all the tables in my database")
3. Wait for response
4. Review SQL tab to learn query pattern
5. Modify for your needs in follow-up message

#### 8.4.4 Use Manual Verification Panel for Critical Queries

**Workflow:**
```
1. Ask question in Chat
2. Get AI response
3. Right sidebar → Manual Verification panel
4. Click "Run verification" (green button)
5. Wait for green checkmark ("Matches manual result")
6. If green: Trust AI answer, proceed with confidence
7. If amber/red: Investigate difference, rephrase question
```

**Why:** Automated verification is faster than manual SQL execution. Builds trust in AI answers.

#### 8.4.5 Keep Backend Running

**Recommendation:** Start backend in dedicated terminal, minimize (don't close)

```bash
# Terminal 1: Backend (leave open)
dotnet run --project src/DatabaseChatApp.Api --urls http://localhost:5176

# Terminal 2: Other commands (git, npm, etc.)
```

**Why:** Restarting backend takes 10-15 seconds. Keeping it running saves time.

---

## 9. Appendix

### 9.1 Glossary

**AI Provider**: Service that generates SQL from natural language (Ollama, OpenAI, Azure)

**Backend API**: .NET application that processes chat requests (`DatabaseChatApp.Api`)

**Connection String**: Text string with database connection parameters (server, database, credentials)

**Frontend**: React web application (user interface)

**Health Check**: System status verification (API, Database, AI services)

**Insight Tab**: Natural language answer to user question

**LocalDB**: Lightweight SQL Server for development (no full SQL Server installation needed)

**LLM**: Large Language Model (AI that understands natural language and generates SQL)

**Manual Verification**: Automated comparison of AI results vs. manually executed SQL

**Ollama**: Open-source tool for running LLMs locally (no cloud API needed)

**SQL Tab**: Generated SQL query displayed in chat response

**Data Tab**: Raw query results (table format) displayed in chat response

### 9.2 Error Message Reference

| Error Message | Meaning | Fix Section |
|--------------|---------|-------------|
| "Connection test failed" | Cannot connect to database | [7.1.2](#712-database-connection-issues) |
| "✗ Disconnected" (Ollama) | Ollama service not running | [7.1.1](#711-ollama-connection-issues) |
| "Failed to save settings" | Backend API error or file permissions | [7.5.1](#751-settings-not-saving) |
| "Request was cancelled" | User clicked Cancel or timeout reached | [7.2](#72-slowtimeout-queries) |
| "No AI provider configured" | Settings not configured | [Quick Start Step 3](#quick-start-checklist-) |
| "Invalid connection string" | Syntax error in connection string | [Section 5](#5-connection-strings-reference) |
| "Invalid object name 'Table'" | Table doesn't exist or wrong name | [7.3.1](#731-schema-misunderstanding) |

### 9.3 Keyboard Shortcuts Quick Reference

| Shortcut | Action | Context |
|----------|--------|---------|
| **Enter** | Send chat message | Chat input field focused |
| **Shift+Enter** | New line (don't send) | Chat input field focused |
| **Ctrl+Enter** | Alternative send | Chat input field focused |
| **F5** / **Ctrl+R** | Refresh page | Any page |
| **F12** | Open developer console | Any page |
| **Ctrl+C** | Copy SQL | SQL tab, select text first |

### 9.4 Related Documentation

**External Resources:**
- Ollama: https://ollama.ai/docs
- OpenAI API: https://platform.openai.com/docs
- SQL Server Connection Strings: https://www.connectionstrings.com/sql-server/
- PostgreSQL Connection Strings: https://www.connectionstrings.com/postgresql/
- MySQL Connection Strings: https://www.connectionstrings.com/mysql/

**Project Documentation:**
- Backend API: `src/DatabaseChatApp.Api/README.md` (if exists)
- Frontend: `src/DatabaseChatApp.Web/README.md` (if exists)
- CLAUDE.md: Project-specific instructions for AI development

---

## 📧 Support

**If you encounter issues not covered in this guide:**

1. **Check browser console** (F12) for technical error messages
2. **Check backend terminal** for server-side errors
3. **Review this guide's Troubleshooting section** ([Section 7](#7-troubleshooting))
4. **Open GitHub issue** with:
   - Steps to reproduce
   - Screenshots (especially health status panel)
   - Browser console errors (copy/paste text)
   - Backend terminal output (copy last 20 lines)

---

**End of User Guide**

*Thank you for using Chat2DB! Happy querying! 🎉*
