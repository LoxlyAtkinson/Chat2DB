# Chat2DB Project Constitution

## Project Mission
Build a production-ready database chat application that rivals DBChatPro by providing natural language database interaction with enterprise-grade reliability and extensibility.

## Non-Negotiable Principles

### 1. Architecture First
- **Clean Architecture**: Maintain strict separation between Core, Infrastructure, and API layers
- **Dependency Injection**: All services must be properly registered and injected
- **SOLID Principles**: Code must follow SOLID design principles
- **Interface Segregation**: Prefer small, focused interfaces over large ones

### 2. Multi-Database Support
- **Provider Pattern**: All database providers must implement IDatabaseService
- **SQL Server Priority**: Primary support with full feature parity
- **Extensible Design**: Easy addition of MySQL, PostgreSQL, Oracle providers
- **Connection Abstraction**: Database-agnostic query execution

### 3. AI Integration Excellence
- **Provider Abstraction**: Support multiple AI providers (OpenAI, Ollama, future providers)
- **Prompt Engineering**: Maintain database-specific prompts for optimal SQL generation
- **Error Handling**: Graceful degradation when AI services are unavailable
- **Context Awareness**: AI must understand database schema and user intent

### 4. Testing Mandatory
- **Test-Driven Development**: Write tests before implementation
- **Coverage Requirements**: Minimum 80% test coverage for Core and Infrastructure
- **Integration Testing**: End-to-end testing of AI + Database workflows
- **Mocking Strategy**: Proper test doubles for external dependencies

### 5. User Experience Priority
- **Intuitive Interface**: Both simple HTML and advanced React interfaces
- **Real-time Feedback**: Immediate response to user actions
- **Error Communication**: Clear, actionable error messages
- **Performance**: Sub-3-second response times for queries

### 6. Security by Design
- **Input Validation**: All user inputs must be validated and sanitized
- **SQL Injection Prevention**: Use parameterized queries exclusively
- **Connection Security**: Secure credential storage and transmission
- **Audit Logging**: Track all database operations and AI interactions

### 7. Configuration Management
- **Environment-Aware**: Different settings for Development, Testing, Production
- **Secret Management**: Use user secrets and environment variables
- **Provider Selection**: Runtime switching between AI and database providers
- **Validation**: Configuration validation on startup

### 8. Scalability Considerations
- **Stateless Design**: API must be stateless for horizontal scaling
- **Connection Pooling**: Efficient database connection management
- **Caching Strategy**: Cache schema information and common queries
- **Rate Limiting**: Protect against abuse and API overuse

## Technology Stack Standards

### Backend
- **.NET 8.0+**: Latest LTS version
- **ASP.NET Core**: For API development
- **Entity Framework Core**: For complex data operations (when needed)
- **Microsoft.Data.SqlClient**: For SQL Server connectivity

### Frontend
- **React 18+**: Modern React with hooks
- **TypeScript**: Type safety mandatory
- **Vite**: Build tool and development server
- **TailwindCSS**: Utility-first CSS framework
- **React Query**: For API state management

### AI Integration
- **OpenAI SDK**: For cloud AI services
- **HTTP Client**: For local LLM integration (Ollama)
- **Prompt Templates**: Structured, reusable prompts
- **Response Parsing**: Robust SQL extraction and validation

### Testing
- **xUnit**: Primary testing framework
- **FluentAssertions**: Readable test assertions
- **TestContainers**: Integration testing with real databases
- **Playwright**: End-to-end UI testing

## Development Workflow

### 1. Specification-Driven Development
- Start with clear feature specifications
- Define acceptance criteria before coding
- Create implementation plans with technical details
- Break down into discrete, testable tasks

### 2. Code Quality Gates
- All code must pass static analysis
- No code without corresponding tests
- Peer review required for all changes
- Performance testing for database operations

### 3. Documentation Standards
- API documentation with Swagger/OpenAPI
- Inline code documentation for complex logic
- Architecture decision records (ADRs)
- User-facing documentation for features

## Success Metrics

### Technical Metrics
- **Query Accuracy**: >95% correct SQL generation
- **Response Time**: <3 seconds for simple queries, <10 seconds for complex
- **Uptime**: 99.9% availability
- **Test Coverage**: >80% line coverage

### User Experience Metrics
- **Task Completion Rate**: >90% successful query completion
- **User Satisfaction**: Measured through feedback and usage analytics
- **Error Rate**: <5% of queries result in errors
- **Learning Curve**: New users productive within 10 minutes

This constitution serves as the immutable foundation for all development decisions on the Chat2DB project. Any code, feature, or architectural decision that conflicts with these principles must be rejected or the constitution must be explicitly amended through team consensus.