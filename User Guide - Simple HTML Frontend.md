# Chat2DB User Guide - Simple HTML Frontend

**Version 2.0 | Last Updated: October 2025**

---

## 📖 About This Guide

This guide documents the **Simple HTML Frontend** - the default single-page interface for Chat2DB.

**What This Interface Provides:**
- ✅ Database connection testing
- ✅ Natural language chat with your database
- ✅ SQL generation and execution
- ✅ Results displayed in tables
- ✅ Simple, lightweight interface (no build process needed)

**What This Interface Does NOT Provide:**
- ❌ Settings UI (must edit `appsettings.json` file)
- ❌ Data Sources management UI
- ❌ Manual verification panel
- ❌ Health monitoring dashboard

**For advanced features**, see the React SPA (requires `npm run build`).

---

## Table of Contents

1. [Quick Start ⭐](#quick-start-)
2. [Interface Overview](#interface-overview)
3. [Configuration (appsettings.json)](#configuration)
4. [Using the Chat Interface](#using-the-chat-interface)
5. [Connection Strings Reference](#connection-strings-reference)
6. [Troubleshooting](#troubleshooting)
7. [Tips & Best Practices](#tips--best-practices)

---

## Quick Start ⭐

⏱️ **5-minute path to your first working query**

### Prerequisites

- [ ] .NET 8 SDK installed
- [ ] Ollama installed and running (`ollama serve`) **OR** OpenAI API key
- [ ] A database with sample data

### Steps

**1. Configure AI Provider**

📍 **File Location:** `src/DatabaseChatApp.Api/appsettings.json`

**For Ollama (Local AI):**

1. Open `appsettings.json` in text editor
2. Find the `"Ollama"` section:
   ```json
   "Ollama": {
     "BaseUrl": "http://localhost:11434",
     "Model": "llama3.1:8b",
     "TimeoutSeconds": 180
   }
   ```
3. Verify Ollama is running:
   ```bash
   ollama serve
   ```
   (Leave this terminal open)

4. Verify model is downloaded:
   ```bash
   ollama list
   ```
   - If `llama3.1:8b` not listed: `ollama pull llama3.1:8b`

**For OpenAI (Cloud API):**

1. Open `appsettings.json`
2. Find the `"OpenAI"` section:
   ```json
   "OpenAI": {
     "ApiKey": "YOUR_OPENAI_API_KEY",
     "Model": "gpt-3.5-turbo"
   }
   ```
3. Replace `YOUR_OPENAI_API_KEY` with your actual key from https://platform.openai.com/api-keys

4. Change the `"Chat"` provider:
   ```json
   "Chat": {
     "Provider": "OpenAI"
   }
   ```

⚠️ **SECURITY**: Never commit `appsettings.json` with real API keys. Use environment variables for production.

**2. Start Backend API**

```bash
cd "c:\Users\loxly\Desktop\Projects\Loxly - Personal Projects\Chat2DB"
dotnet run --project src/DatabaseChatApp.Api --urls http://localhost:5176
```

- **Expected output**: `Now listening on: http://localhost:5176`
- **Keep this terminal open** (backend must run continuously)

**3. Open Application**

- Browser: http://localhost:5176
- **Expected**: Simple page with title "Chat2DB - Database Chat"

**4. Test Database Connection**

📍 **Location:** Top of page, "Connection String" section

1. **Enter connection string** in the input field:
   ```
   Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
   ```
   (or use your own database - see [Connection Strings Reference](#connection-strings-reference))

2. **Click "Test Connection" button** (purple button)

3. **Expected outcome**:
   - Below connection field: `Provider: SqlServer | Database: ChatDbDev`
   - OR: "Connection successful."

4. **If error**:
   - Check database exists
   - Verify connection string format
   - See [Troubleshooting](#troubleshooting)

**5. Ask Your First Question**

📍 **Location:** Bottom of page, chat input field

1. **Type question** in input field:
   ```
   How many users do I have?
   ```
   (Adjust table name to match your database)

2. **Click "Send" button** or press **Enter**

3. **Expected behavior**:
   - Status changes to "Sending request..."
   - **Wait 30-90 seconds** (Ollama is slow, this is NORMAL)
   - User message appears: "You: How many users do I have?"
   - Bot message appears with:
     - Natural language answer
     - SQL query
     - Results table (if query returned data)

⏱️ **Timing Expectations:**
- First query after starting Ollama: 60-90 seconds (model loading)
- Subsequent queries: 30-60 seconds
- If using OpenAI: 3-10 seconds

**6. Verify Answer**

✅ **Check three things:**

1. **Natural Language Answer** - Does bot message directly answer your question?
   - Example: "You have 3 users" (good) vs "Here's the SQL:" (bad)

2. **SQL Query** - Does generated SQL look correct?
   - Check table names match your database
   - Check column names are correct

3. **Results Table** - Do results match the answer?
   - If answer says "3 users", table should show 3 rows

🎉 **Success!** You've completed your first query.

---

## Interface Overview

### Page Layout

```
┌─────────────────────────────────────────────┐
│ Chat2DB - Database Chat                     │ ← Header
├─────────────────────────────────────────────┤
│ Connection String: [input field          ] │ ← Connection Panel
│ [TEST CONNECTION]  Provider: SqlServer...  │
├─────────────────────────────────────────────┤
│ Status: Ready to chat...                    │ ← Status Line
├─────────────────────────────────────────────┤
│ ╔═════════════════════════════════════════╗ │
│ ║ Chat Box (scrollable)                   ║ │ ← Chat History
│ ║ You: How many users?                    ║ │
│ ║ Bot: You have 3 users                   ║ │
│ ║ Bot: SQL: SELECT COUNT(*) FROM Users    ║ │
│ ║ [Results Table]                         ║ │
│ ╚═════════════════════════════════════════╝ │
├─────────────────────────────────────────────┤
│ [Type your message...         ] [Send]     │ ← Chat Input
└─────────────────────────────────────────────┘
```

### UI Elements

**1. Connection String Input**
- **Label**: "Connection String"
- **Purpose**: Enter database connection string
- **Placeholder**: `Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;`

**2. Test Connection Button**
- **Label**: "Test Connection" (displayed as shown, Title Case)
- **Color**: Purple background
- **Purpose**: Verify database connectivity
- **Click behavior**: Tests connection, shows result below

**3. Connection Info Line**
- **Location**: Below connection input
- **Format**: `Provider: SqlServer | Database: ChatDbDev`
- **Shows**: Current connection details

**4. Status Line**
- **Location**: Above chat box
- **Default**: "Ready to chat with your database using the configured AI provider."
- **During query**: "Sending request..."

**5. Chat Box**
- **Height**: Fixed (320px)
- **Background**: Light gray (#fafafa)
- **Behavior**: Auto-scrolls to bottom on new messages

**6. Chat Input**
- **Width**: 80% of page
- **Placeholder**: "Type your message..."
- **Submit**: Send button or Enter key

**7. Send Button**
- **Type**: Submit button
- **Position**: Right of input field

---

## Configuration

### appsettings.json File

📍 **Location:** `src/DatabaseChatApp.Api/appsettings.json`

**Complete structure:**

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  "Chat": {
    "Provider": "Ollama"
  },
  "ConnectionStrings": {
    "SqlServer": "Server=localhost;Database=ChatDb;User Id=sa;Password=your_password;",
    "MySql": "Server=localhost;Database=ChatDb;User=root;Password=your_password;",
    "PostgreSql": "Host=localhost;Database=ChatDb;Username=postgres;Password=your_password;"
  },
  "OpenAI": {
    "ApiKey": "YOUR_OPENAI_API_KEY",
    "Model": "gpt-3.5-turbo"
  },
  "Ollama": {
    "BaseUrl": "http://localhost:11434",
    "Model": "llama3.1:8b",
    "TimeoutSeconds": 180
  }
}
```

### Configuration Options

#### Chat Provider Selection

```json
"Chat": {
  "Provider": "Ollama"
}
```

**Valid values:**
- `"Ollama"` - Local AI (no API key needed, requires Ollama running)
- `"OpenAI"` - Cloud API (requires API key, fastest responses)
- `"Azure"` - Azure OpenAI (enterprise option)

⚠️ **IMPORTANT**: After changing provider, **restart backend** (`Ctrl+C`, then `dotnet run` again)

#### Ollama Configuration

```json
"Ollama": {
  "BaseUrl": "http://localhost:11434",
  "Model": "llama3.1:8b",
  "TimeoutSeconds": 180
}
```

**Fields:**
- `BaseUrl`: Ollama server address (default: `http://localhost:11434`)
- `Model`: Model to use (options: `llama3.1:8b`, `codellama:13b`, `sqlcoder:latest`, `qwen2.5:7b`)
- `TimeoutSeconds`: Max wait time (default: 180 seconds / 3 minutes)

**Available Models:**

| Model | Speed | Accuracy | RAM Required | Best For |
|-------|-------|----------|--------------|----------|
| `llama3.1:8b` | ⚡⚡ Medium | ⭐⭐⭐ Good | 8GB | **Recommended** - balanced |
| `sqlcoder:latest` | ⚡⚡⚡ Fast | ⭐⭐ Basic | 6GB | Quick SQL generation |
| `codellama:13b` | ⚡ Slow | ⭐⭐⭐ Excellent | 16GB | Complex queries |
| `qwen2.5:7b` | ⚡⚡ Medium | ⭐⭐⭐ Good | 8GB | Multilingual support |

**To download a model:**
```bash
ollama pull llama3.1:8b
```

#### OpenAI Configuration

```json
"OpenAI": {
  "ApiKey": "sk-...",
  "Model": "gpt-3.5-turbo"
}
```

**Fields:**
- `ApiKey`: Your OpenAI API key (get from https://platform.openai.com/api-keys)
- `Model`: GPT model to use

**Available Models:**

| Model | Speed | Cost (approx.) | Best For |
|-------|-------|---------------|----------|
| `gpt-3.5-turbo` | ⚡⚡⚡ Fast | $0.002/query | **Recommended** - cost-effective |
| `gpt-4` | ⚡ Slow | $0.02/query | Maximum accuracy |
| `gpt-4-turbo` | ⚡⚡ Medium | $0.01/query | Balanced |

---

## Using the Chat Interface

### Asking Questions

**Question Types Supported:**

1. **Count Queries**
   ```
   How many users do I have?
   How many orders were placed today?
   Count active customers
   ```

2. **List/Show Queries**
   ```
   Show me all users
   List the last 10 orders
   Display user emails
   ```

3. **Aggregation Queries**
   ```
   What's the total sales for 2024?
   Average order value
   Sum of all invoices
   ```

4. **Filtered Queries**
   ```
   Show me users created in the last 30 days
   Orders where total > 1000
   Active customers from California
   ```

5. **Schema Discovery**
   ```
   What tables are in the database?
   Show me columns in the Users table
   Describe the Orders table structure
   ```

### Response Format

**Bot responses contain:**

1. **Natural Language Answer**
   - "You: [your question]"
   - "Bot: [conversational answer]"

2. **SQL Query** (if executed)
   - "Bot: SQL: [generated SQL query]"

3. **Results Table** (if data returned)
   - HTML table with column headers
   - Scrollable if many rows

**Example Response:**
```
You: How many users do I have?

Bot: You have 3 users in the Users table.

Bot: SQL:
SELECT COUNT([Id]) FROM [Users]

Bot: [Results Table]
┌────────┐
│ Count  │
├────────┤
│ 3      │
└────────┘
```

### Understanding Query Times

⏱️ **Expected Response Times:**

| Scenario | Ollama | OpenAI |
|----------|--------|--------|
| First query after startup | 60-90s | 5-10s |
| Simple count query | 30-50s | 3-5s |
| Complex join query | 50-90s | 5-10s |
| Schema discovery | 20-40s | 2-5s |

**Why is Ollama slow?**
- Model loading (first query)
- CPU-based inference (no GPU in most setups)
- Large context processing

💡 **TIP**: Use OpenAI for production if speed matters. Use Ollama for development/cost savings.

---

## Connection Strings Reference

### SQL Server (LocalDB)

**For Development/Testing:**
```
Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;
```

- `(localdb)\MSSQLLocalDB` - LocalDB instance (comes with Visual Studio or SQL Server Express)
- `Trusted_Connection=True` - Windows authentication (no password needed)

**To create database:**
```sql
-- In SQL Server Management Studio (SSMS) or sqlcmd:
CREATE DATABASE ChatDbDev;
```

### SQL Server (Standard)

**With SQL Authentication:**
```
Server=localhost;Database=ChatDb;User Id=sa;Password=YourPassword123;
```

**With Windows Authentication:**
```
Server=localhost;Database=ChatDb;Trusted_Connection=True;
```

### Azure SQL Database

```
Server=myserver.database.windows.net;Database=ChatDb;User Id=sqladmin;Password=SecurePass123!;Encrypt=True;
```

- Find server name: Azure Portal → SQL Database → Overview → Server name

### PostgreSQL

**Local:**
```
Host=localhost;Database=ChatDb;Username=postgres;Password=postgres;
```

**Remote with SSL:**
```
Host=db.example.com;Port=5432;Database=ChatDb;Username=dbuser;Password=SecurePass;SSL Mode=Require;
```

### MySQL

**Local:**
```
Server=localhost;Database=ChatDb;User=root;Password=rootpass;
```

**Remote:**
```
Server=mysql.example.com;Database=ChatDb;User=appuser;Password=SecurePass;
```

### SQLite

**File-based:**
```
Data Source=C:\databases\demo.db;
```

- Creates file if doesn't exist
- Use absolute path or relative path (`.\demo.db`)

---

## Troubleshooting

### Problem: Chat Takes Too Long (60+ seconds)

**Expected Behavior:**
- Ollama: 30-90 seconds per query (NORMAL)
- OpenAI: 3-10 seconds

**If exceeds 3 minutes:**
1. Check `appsettings.json` → `Ollama` → `TimeoutSeconds` (default: 180)
2. Check Ollama is running: `ollama list` in terminal
3. Check system RAM: Ollama needs 8GB+ free
4. Try faster model: Change `Model` to `"sqlcoder:latest"` in appsettings.json
5. Or switch to OpenAI

### Problem: "Connection failed" when testing database

**Diagnostic steps:**

1. **Check connection string format**
   - SQL Server: `Server=...;Database=...;`
   - PostgreSQL: `Host=...;Database=...;`
   - MySQL: `Server=...;Database=...;`

2. **Verify database exists**
   - SQL Server: Open SSMS, connect, check database list
   - PostgreSQL: `psql -l` (list databases)
   - MySQL: `mysql -e "SHOW DATABASES;"`

3. **Check service is running**
   - SQL Server: Services → SQL Server → Running
   - PostgreSQL: Services → PostgreSQL → Running
   - MySQL: Services → MySQL → Running

4. **Test connection manually**
   ```bash
   # SQL Server
   sqlcmd -S "(localdb)\MSSQLLocalDB" -d ChatDbDev -Q "SELECT 1"

   # PostgreSQL
   psql -h localhost -U postgres -d ChatDb -c "SELECT 1"

   # MySQL
   mysql -h localhost -u root -p -D ChatDb -e "SELECT 1"
   ```

### Problem: "Bot: Error: HTTP 500"

**Cause:** Backend API error

**Fix:**
1. Check backend terminal for error message
2. Common errors:
   - **"No AI provider configured"**: Check `appsettings.json` → `Chat` → `Provider`
   - **"Ollama connection failed"**: Start Ollama (`ollama serve`)
   - **"Invalid API key"**: Check OpenAI API key in appsettings.json

### Problem: Backend won't start

**Error: "Port 5176 already in use"**

```bash
# Find process using port
netstat -ano | findstr :5176

# Kill process (replace PID with actual number)
taskkill /PID [number] /F
```

**Error: "dotnet command not found"**
- Install .NET 8 SDK: https://dotnet.microsoft.com/download

### Problem: Wrong AI provider being used

**Check:** `appsettings.json` → `Chat` → `Provider`

**Valid values:** `"Ollama"`, `"OpenAI"`, `"Azure"`

**After changing:** Restart backend (`Ctrl+C`, then `dotnet run` again)

---

## Tips & Best Practices

### Writing Better Questions

**Be Specific:**
- ❌ "Show me data"
- ✅ "Show me all columns from the Users table"

**Include Filters:**
- ❌ "Show me users"
- ✅ "Show me users where Active is true"

**Name Tables:**
- ❌ "How many records?"
- ✅ "How many records in the Orders table?"

**Specify Time Ranges:**
- ❌ "Recent orders"
- ✅ "Orders from the last 7 days"

### Performance Optimization

**Warm Up Ollama:**
1. Start Ollama: `ollama serve`
2. Send simple test query: "Hello"
3. Wait 60 seconds for first response
4. Subsequent queries will be faster (30-50s)

**Use Faster Models:**
- For quick SQL-only: `"sqlcoder:latest"`
- For balanced: `"llama3.1:8b"` (recommended)
- For complex queries: `"codellama:13b"`

**Switch to OpenAI for Production:**
- 10x faster than Ollama
- $0.002 per query (gpt-3.5-turbo)
- Change `appsettings.json` → `Chat` → `Provider` to `"OpenAI"`

### Security Best Practices

**Never Commit Credentials:**
```json
// ❌ BAD: Committed to git
"OpenAI": {
  "ApiKey": "sk-real-key-here"
}
```

**Use Environment Variables (Production):**
```json
// ✅ GOOD: Reference environment variable
"OpenAI": {
  "ApiKey": "%OPENAI_API_KEY%"
}
```

```bash
# Set environment variable
export OPENAI_API_KEY="sk-real-key-here"
```

**Use Read-Only Database Accounts:**
```sql
-- SQL Server: Create read-only user
CREATE LOGIN chat_readonly WITH PASSWORD = 'SecurePass123!';
CREATE USER chat_readonly FOR LOGIN chat_readonly;
USE ChatDb;
EXEC sp_addrolemember 'db_datareader', 'chat_readonly';
```

Connection string:
```
Server=localhost;Database=ChatDb;User Id=chat_readonly;Password=SecurePass123!;
```

---

## Advanced: React SPA Frontend

For advanced features (Settings UI, Data Sources management, Manual Verification), use the React SPA:

**Setup:**
```bash
cd src/DatabaseChatApp.Web
npm install
npm run build
```

**Run:**
```bash
# Terminal 1: Backend
dotnet run --project src/DatabaseChatApp.Api --urls http://localhost:5176

# Terminal 2: Frontend dev server
cd src/DatabaseChatApp.Web
npm run dev
```

**Access:** http://localhost:5177 (Vite dev server)

See separate guide: [User Guide - React SPA.md](User%20Guide%20-%20React%20SPA.md)

---

## Appendix

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| **Enter** | Send chat message |
| **F5** / **Ctrl+R** | Refresh page |
| **F12** | Open browser developer console |

### Error Messages Reference

| Error | Meaning | Fix |
|-------|---------|-----|
| "Connection failed" | Cannot connect to database | Check connection string, verify database exists |
| "HTTP 500" | Backend API error | Check backend terminal for error details |
| "Request timeout" | Query took > 180 seconds | Check Ollama is running, or increase timeout in appsettings.json |

### Glossary

- **Backend API**: .NET application processing chat requests
- **Connection String**: Text with database connection parameters
- **Frontend**: HTML/JavaScript web interface
- **LLM**: Large Language Model (AI generating SQL)
- **Ollama**: Tool for running LLMs locally
- **Provider**: AI service (Ollama, OpenAI, Azure)

---

**End of Guide**

*Thank you for using Chat2DB! 🎉*
