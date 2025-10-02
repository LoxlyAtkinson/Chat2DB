# Claude Code Assistant Configuration

## ⚠️ CORE WORKFLOW REQUIREMENTS

**NON-NEGOTIABLE for ALL tasks:**

1. **SEQUENTIAL THINKING**: Use MCP server analysis before ANY task
2. **IMMEDIATE TESTING**: Test every implementation after completion
3. **PLAYWRIGHT SIMULATION**: Always simulate user experience end-to-end
4. **DOCUMENTATION**: Update this file with workflow changes

**Command**: `docker run --rm -i vonwig/mcp-sequential-thinking`

## Testing Protocol

**MANDATORY for every implementation:**

### Required Steps
1. **Build Verification**: `dotnet build`
2. **Test Execution**: `dotnet test` (if exists)
3. **Manual Testing**: User-facing functionality
4. **Final Confirmation**: Playwright MCP end-to-end validation

### Commands
```bash
dotnet build
dotnet test
dotnet run --project src/DatabaseChatApp.Api
```

### Failure Response
- Fix immediately before proceeding
- Test all new services, APIs, and database operations

## Available MCP Servers

### Essential Servers
- **Sequential Thinking** ⭐: `vonwig/mcp-sequential-thinking` - ALL tasks
- **Playwright**: `@playwright/mcp@0.0.39` - E2E testing, automation
- **GitHub**: `@edjl/github-mcp@1.0.7` - Repository management
- **Docker**: `docker-mcp-server@1.0.0` - Container management

### Database Servers
- **PostgreSQL**: `mcp/postgres` - DB operations, schema analysis
- **ClickHouse**: `mcp/clickhouse` - Analytics queries

### Additional Servers
- **Puppeteer**: Browser automation, PDF generation
- **N8N**: `@leonardsellem/n8n-mcp-server@0.1.8` - Workflow automation
- **DigitalOcean**: `@digitalocean/mcp@1.0.10` - Cloud infrastructure
- **Grafana**: Dashboard creation, metrics visualization

## Project Configuration

### Database
- **Connection**: `Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;`
- **Setup**: See `docs/local-sqlserver-setup.md`

### AI Providers
- **Ollama**: Local LLM (Production Ready)
- **OpenAI**: GPT-3.5/4 (Configured)
- **Azure OpenAI**: (Configured)

### Commands
```bash
dotnet build
dotnet test
dotnet run --project src/DatabaseChatApp.Api
```

## Completed Phases

### ✅ Phase 1-3: Critical Issues Resolved
- Chat timeout handling with progress indicators
- Error handling and user feedback systems
- Settings → Chat connection state management
- Health check API endpoints
- Playwright test infrastructure
- Backend API integration (SettingsController)

### Current Platform Status
- **Infrastructure**: Fully operational (Backend + Frontend + Database)
- **Core Features**: Chat functionality working end-to-end
- **LLM Support**: Ollama (working), OpenAI (ready), Azure (configured)
- **Testing**: Comprehensive Playwright MCP validation framework
- **Production Ready**: Yes, with documented improvement opportunities

### Future Priorities
- MySQL and PostgreSQL providers
- Authentication and authorization
- Enhanced MCP server integration
- Advanced UI features and visualizations


## Critical Learnings & Patterns

### Build Process
**Pattern**: STOP → BUILD → RUN (never build while running)
- MSB3027 error = application file locking
- Always check: `tasklist | findstr dotnet` before building
- Kill if needed: `taskkill /PID [number] /F`

### Testing Methodology
**Playwright MCP Final Confirmation Rule**: After claiming completion, MUST run one more end-to-end test before declaring success

**Working Patterns**:
- Use specific selectors: `form input[placeholder*='Ask']`, `button:has-text("Test Connection")`
- Test complete workflows: Settings → Save → Chat
- Validate backend integration, not just frontend
- Screenshot documentation for verification

**Anti-Patterns**:
- Assuming state persists between components
- Testing only frontend without backend
- Reporting success without final Playwright MCP confirmation

## Command Reference

### Reliable Commands (✅ Proven)
```bash
# Sequential Thinking
docker run --rm -i vonwig/mcp-sequential-thinking

# Process Management
tasklist | findstr dotnet
taskkill /PID [number] /F
netstat -ano | findstr :PORT_NUMBER

# Build Workflow
tasklist | findstr dotnet    # Check processes
taskkill /PID [number] /F    # Kill if needed
dotnet build                 # Build
dotnet run --project [path]  # Run

# Playwright Testing
# Use Task tool wrapper with general-purpose subagent
```

### Known Failures (❌ Avoid)
- Direct Playwright commands in Git Bash (use Task tool wrapper)
- Complex PowerShell in Git Bash (nested quotes fail)
- Building while app running (MSB3027 file locking)
- Mock API testing without backend validation

### Success Indicators
- Build: Zero compilation errors
- API: Backend endpoints return 200 responses
- Playwright: Complete user workflows functional
- Config: Environment settings aligned

### Key Workflows
1. **Testing**: Sequential Thinking → Task Tool → Playwright → Final Confirmation
2. **Building**: Process Check → Stop → Build → Run
3. **Configuration**: Read → Analyze → Fix → Validate

## Frontend/Backend Relay Coordination

**Strategy**: Maximize independent parallel development, minimize handoff dependencies

### Round 1: Independent Parallel Development (Days 1-3)

**Backend**:
- LLM Performance Testing Framework
- Enhanced Data Source Scanning Engine
- Learning Mode Memory System

**Frontend**:
- Multi-Dataset Selection Interface
- LLM Comparison Dashboard
- Learning Mode Training Interface

### Round 2: First Handoff (Day 4) - Backend → Frontend
- Backend delivers: Functional API endpoints with documentation
- Frontend integrates: API layer, data flow, UX enhancements

### Round 3: Second Handoff (Day 7) - Frontend → Backend
- Frontend delivers: UX insights, performance bottlenecks
- Backend optimizes: Performance tuning, advanced analytics

### Round 4: Final Integration (Days 10-12)
- Joint E2E testing and validation
- Production optimization and deployment prep

### Handoff Validation
**Backend → Frontend**: All endpoints functional, data models published, benchmarks established
**Frontend → Backend**: UX bottlenecks identified, optimization requirements specified
**Final**: Playwright MCP validation, performance testing, 100% feature completion

## Verification & Truth Validation Protocol

### Core Principle
**Assume all claims are false until proven through Playwright MCP with sequential thinking analysis**

### Verification Methodology
1. Make Initial Claim/Finding
2. Apply Sequential Thinking → Analyze claim validity
3. Execute Playwright MCP → Test actual functionality
4. Compare Results → Manual vs AI vs Claimed outcome
5. Document Truth → Proven/Disproven with evidence

### Chat Interface Validation Sequence
1. SQL Query Execution via chat interface
2. AI Response Capture
3. Manual Database Verification (same query)
4. Answer Comparison (AI vs Manual results)
5. Relevance Validation (addresses question?)

### Truth Validation Criteria
- ✅ **Proven**: AI answer matches manual database results exactly
- ❌ **Disproven**: AI answer differs from manual results
- ⚠️ **Investigation Required**: Discrepancies need sequential thinking analysis

### Required Evidence
- Screenshot of AI response in chat
- Screenshot/data of manual database results
- Analysis of AI vs Manual match
- Validation of answer relevance
- Sequential thinking analysis of discrepancies