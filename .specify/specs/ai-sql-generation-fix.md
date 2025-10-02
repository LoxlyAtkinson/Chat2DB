# Specification: AI SQL Generation Fix

## What
Fix critical AI SQL generation issue where queries intermittently use backticks (`) instead of square brackets ([]) for SQL Server column identifiers, causing syntax errors and query failures.

## Why
- **Critical Impact**: Natural language queries fail unpredictably, breaking core functionality
- **User Experience**: Users receive confusing SQL syntax errors instead of results
- **Constitutional Violation**: Current accuracy ~85%, target >95% (constitution.md:106)
- **Production Readiness**: Blocking production deployment due to reliability issues

## Problem Analysis
Current SQL generation produces inconsistent identifier quoting:
- **Correct**: `SELECT [Name], [Age] FROM [Users]`
- **Incorrect**: `SELECT `Name`, `Age` FROM `Users``
- **Impact**: SQL Server rejects backtick syntax, causing query execution failures

## Root Causes Identified
1. **Prompt Inconsistency**: AI providers receiving different or unclear SQL Server syntax instructions
2. **Model Behavior**: LLMs defaulting to MySQL/PostgreSQL backtick syntax
3. **Response Processing**: Insufficient validation of generated SQL syntax

## Acceptance Criteria

### Primary Requirements
- [ ] SQL generation achieves >95% accuracy with proper SQL Server syntax
- [ ] All generated queries use square brackets `[column]` for identifiers when needed
- [ ] Zero backtick usage in SQL Server query generation
- [ ] Consistent behavior across OpenAI and Ollama providers

### Technical Requirements
- [ ] Enhanced prompts explicitly specify SQL Server T-SQL syntax requirements
- [ ] Response validation detects and corrects improper identifier quoting
- [ ] Comprehensive test coverage for SQL generation scenarios
- [ ] Error handling for malformed SQL with clear user feedback

### Quality Assurance
- [ ] Unit tests for both AI providers with SQL Server syntax validation
- [ ] Integration tests with real database schema scenarios
- [ ] Performance maintains <3 second response time target
- [ ] Backwards compatibility with existing query patterns

## Dependencies
- OpenAI and Ollama AI provider implementations
- DatabaseSchema model for schema context
- SQL Server connection and execution infrastructure
- Existing prompt engineering system

## Constraints
- Must maintain existing IDatabaseService interface
- Cannot break existing functionality for other database providers
- Response time must remain under constitutional limits
- Solution must work with both AI providers consistently

## Success Metrics
- **Query Accuracy**: Increase from ~85% to >95%
- **Syntax Compliance**: 100% SQL Server T-SQL compliance
- **Error Rate**: Reduce AI-related query failures to <2%
- **User Experience**: Zero syntax error complaints from users

## Out of Scope
- Adding new AI providers
- Changing database provider interfaces
- Modifying schema discovery logic
- Adding query caching or optimization features

This specification addresses the most critical blocker to production readiness while maintaining architectural integrity and constitutional compliance.