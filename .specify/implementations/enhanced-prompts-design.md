# Enhanced SQL Server Prompts Design - TASK-003

## Prompt Enhancement Strategy

### Core Improvements
1. **Eliminate Ambiguity**: Remove "if needed" qualifiers
2. **Explicit Prohibitions**: Clear "NEVER use backticks" statements
3. **Positive Examples**: Show correct SQL Server syntax
4. **Negative Examples**: Show what NOT to generate
5. **Authority Enhancement**: Use stronger directive language
6. **Provider Optimization**: Tailor for each AI provider's characteristics

## Enhanced OpenAI Prompt

```csharp
private static string BuildSqlPrompt(string naturalLanguageQuery, DatabaseSchema schema)
{
    var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
    return $"""
You are an expert Microsoft SQL Server T-SQL generator. Your task is to convert natural language requests into valid SQL Server queries with PERFECT syntax compliance.

CRITICAL SQL SERVER SYNTAX REQUIREMENTS:
- ALWAYS use square brackets [ColumnName] for identifiers containing spaces, reserved words, or special characters
- NEVER use backticks (`) - they are invalid in SQL Server
- Use TOP N instead of LIMIT N for row limiting
- Use SQL Server built-in functions (GETDATE(), LEN(), etc.)
- Ensure 100% Microsoft SQL Server T-SQL compatibility

CORRECT EXAMPLES:
✅ SELECT [FirstName], [LastName] FROM [Users]
✅ SELECT TOP 10 [OrderDate] FROM [Orders] WHERE [Status] = 'Active'
✅ SELECT u.[Name], COUNT(o.[OrderId]) FROM [Users] u JOIN [Orders] o ON u.[UserId] = o.[UserId]

INCORRECT - NEVER GENERATE:
❌ SELECT `FirstName`, `LastName` FROM `Users`
❌ SELECT FirstName, LastName FROM Users LIMIT 10
❌ SELECT DATE() or other MySQL/PostgreSQL functions

Database Schema:
{schemaJson}

User Request: {naturalLanguageQuery}

Generate ONLY the SQL Server T-SQL query with no explanation or markdown formatting.
""";
}
```

## Enhanced Ollama Prompt

```csharp
private static string BuildSqlPrompt(string naturalLanguageQuery, DatabaseSchema schema)
{
    var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
    return $"""
TASK: Generate a Microsoft SQL Server T-SQL query from the natural language request below.

MANDATORY SYNTAX RULES - NO EXCEPTIONS:
1. Use square brackets [ColumnName] for ALL identifiers with spaces, reserved words, or special characters
2. ABSOLUTELY NEVER use backticks (`) - SQL Server does not support them
3. Use TOP N syntax instead of LIMIT N
4. Use only SQL Server T-SQL functions and syntax
5. Ensure complete Microsoft SQL Server compatibility

EXAMPLE CORRECT SYNTAX:
✅ SELECT [ProductName], [Price] FROM [Products] WHERE [CategoryId] = 1
✅ SELECT TOP 5 [CustomerName] FROM [Customers] ORDER BY [LastOrderDate] DESC
✅ SELECT c.[Name], SUM(o.[Total]) FROM [Customers] c JOIN [Orders] o ON c.[Id] = o.[CustomerId]

FORBIDDEN SYNTAX - NEVER USE:
❌ Backticks: SELECT `column` FROM `table`
❌ MySQL LIMIT: SELECT * FROM table LIMIT 10
❌ Non-SQL Server functions

Schema Information:
{schemaJson}

Natural Language Request:
{naturalLanguageQuery}

Response Format: Return ONLY the SQL Server T-SQL statement, no explanations.
""";
}
```

## Key Design Differences

### OpenAI Optimizations
- **Authority-based approach**: "You are an expert" establishes role
- **Detailed explanations**: OpenAI models respond well to comprehensive instructions
- **Professional tone**: Matches OpenAI's formal interaction style
- **Complex example patterns**: GPT models handle multi-table examples well

### Ollama Optimizations  
- **Task-oriented approach**: "TASK:" directive works well with local LLMs
- **Explicit rule numbering**: Ollama models follow numbered instructions better
- **Repetitive emphasis**: Local LLMs benefit from repeated key messages
- **Simpler examples**: Start with basic patterns before complex ones
- **Clear formatting**: Structured sections help with prompt following

## Enhanced Prompt Features

### 1. Zero Ambiguity
- Removed all "if needed" qualifiers
- Explicit "ALL identifiers" instruction for brackets
- Clear "NEVER use backticks" prohibition

### 2. Visual Learning
- ✅/❌ emoji patterns for instant recognition
- Side-by-side correct vs incorrect examples
- Multiple complexity levels in examples

### 3. Emphasis Patterns
- **CAPS for critical requirements**
- Repetition of key concepts
- "NO EXCEPTIONS" and "MANDATORY" language

### 4. Specificity
- "Microsoft SQL Server" instead of just "SQL Server"
- "T-SQL" specification for dialect clarity
- Explicit function examples (GETDATE(), LEN())

### 5. Response Format Control
- Clear instruction for output format only
- No markdown or explanation requests
- Direct T-SQL statement requirement

## Validation Strategy

### Test Prompts Against:
1. **Simple queries** with reserved words
2. **Complex joins** with multiple tables  
3. **Aggregations** with grouping
4. **Subqueries** and CTEs
5. **Column names** with spaces and special characters

### Success Criteria:
- **0% backtick usage** in generated SQL
- **100% bracket compliance** for problematic identifiers
- **Consistent TOP N usage** instead of LIMIT
- **SQL Server function usage** exclusively

This enhanced prompt design directly addresses the root causes identified in our analysis and provides clear, unambiguous instructions to both AI providers.