using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Models.Memory;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OpenAI.Chat;

namespace DatabaseChatApp.Infrastructure.Services.Ai;

public sealed class OpenAiAiProvider : IAiProvider
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = false
    };

    private readonly IOptionsMonitor<OpenAiOptions> _optionsMonitor;
    private readonly ILogger<OpenAiAiProvider> _logger;
    private readonly SqlServerSyntaxValidator _syntaxValidator;
    private readonly IVectorStore? _vectorStore;
    private readonly IEmbeddingService? _embeddingService;
    private readonly IMemoryService? _memoryService;

    public OpenAiAiProvider(
        IOptionsMonitor<OpenAiOptions> optionsMonitor, 
        ILogger<OpenAiAiProvider> logger, 
        SqlServerSyntaxValidator syntaxValidator, 
        IVectorStore? vectorStore = null, 
        IEmbeddingService? embeddingService = null,
        IMemoryService? memoryService = null)
    {
        _optionsMonitor = optionsMonitor;
        _logger = logger;
        _syntaxValidator = syntaxValidator;
        _vectorStore = vectorStore;
        _embeddingService = embeddingService;
        _memoryService = memoryService;
    }

    public string Name => "OpenAI";

    public async Task<string> GetChatResponseAsync(string message, CancellationToken cancellationToken = default)
    {
        var client = CreateClient();
        var completion = await client.CompleteChatAsync(new[] { ChatMessage.CreateUserMessage(message) }, cancellationToken: cancellationToken);
        return ExtractChatContent(completion);
    }

    public async Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, CancellationToken cancellationToken = default, string? enhancedContext = null)
    {
        // Generate intelligent context if memory service is available
        IntelligentContext? intelligentContext = null;
        if (_memoryService != null)
        {
            try
            {
                var databaseContext = ComputeStableHash(JsonSerializer.Serialize(schema));
                intelligentContext = await _memoryService.GenerateIntelligentContextAsync(
                    naturalLanguageQuery, schema, databaseContext, cancellationToken);
                
                _logger.LogDebug("Generated intelligent context with confidence {Confidence} for query: {Query}", 
                    intelligentContext.ConfidenceScore, naturalLanguageQuery);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to generate intelligent context for query: {Query}", naturalLanguageQuery);
            }
        }

        // Build enhanced prompt with intelligent context
        var prompt = BuildEnhancedSqlPrompt(naturalLanguageQuery, schema, enhancedContext, intelligentContext);
        var rawSql = await GetChatResponseAsync(prompt, cancellationToken);
        
        var validationResult = _syntaxValidator.ValidateAndCorrect(rawSql);
        
        if (validationResult.HasCorrections)
        {
            _logger.LogWarning("Applied SQL syntax corrections for query: {Query}. Corrections: {Corrections}", 
                naturalLanguageQuery, string.Join("; ", validationResult.Corrections));
        }
        
        if (!validationResult.IsValid)
        {
            _logger.LogError("SQL validation failed for query: {Query}. Errors: {Errors}", 
                naturalLanguageQuery, string.Join("; ", validationResult.ValidationErrors));
        }

        // Learn from successful query if memory service is available
        if (_memoryService != null && validationResult.IsValid)
        {
            try
            {
                // Create a placeholder QueryResult for memory service
                var queryResult = QueryResult.Empty;
                
                await _memoryService.LearnFromSuccessfulQueryAsync(
                    naturalLanguageQuery, validationResult.CorrectedSql, schema, queryResult, cancellationToken);
                
                _logger.LogDebug("Learned from successful query: {Query}", naturalLanguageQuery);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to learn from successful query: {Query}", naturalLanguageQuery);
            }
        }
        
        // Store query embedding in vector database if services are available
        if (_vectorStore != null && _embeddingService != null && validationResult.IsValid)
        {
            try
            {
                var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(naturalLanguageQuery, cancellationToken);
                
                var metadata = new Dictionary<string, object>
                {
                    ["type"] = "query",
                    ["query"] = naturalLanguageQuery,
                    ["sql"] = validationResult.CorrectedSql,
                    ["database"] = ComputeStableHash(JsonSerializer.Serialize(schema)),
                    ["created_at"] = DateTimeOffset.UtcNow.ToString("O"),
                    ["provider"] = Name,
                    ["confidence"] = intelligentContext?.ConfidenceScore ?? 0.5f,
                    ["similar_queries_count"] = intelligentContext?.SimilarQueries.Count ?? 0,
                    ["schema_knowledge_count"] = intelligentContext?.SchemaKnowledge.Count ?? 0
                };
                
                var queryId = $"query:{Guid.NewGuid()}";
                await _vectorStore.StoreEmbeddingAsync(queryId, queryEmbedding, metadata, cancellationToken);
                
                _logger.LogDebug("Stored query embedding for: {Query}", naturalLanguageQuery);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to store query embedding for: {Query}", naturalLanguageQuery);
                // Don't throw - this is supplementary functionality
            }
        }
        
        return validationResult.CorrectedSql;
    }

    public Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, CancellationToken cancellationToken = default)
    {
        var prompt = BuildExplainPrompt(userQuestion, sqlQuery, queryResult, schema);
        return GetChatResponseAsync(prompt, cancellationToken);
    }

    public async Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, CancellationToken cancellationToken = default)
    {
        var prompt = BuildSuggestionsPrompt(schema);
        var response = await GetChatResponseAsync(prompt, cancellationToken);
        if (TryParseJsonArray(response, out var suggestions))
        {
            return suggestions;
        }

        return response
            .Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries)
            .Select(static suggestion => suggestion.TrimStart('-', '*', ' '))
            .Where(static suggestion => !string.IsNullOrWhiteSpace(suggestion))
            .ToArray();
    }

    private ChatClient CreateClient()
    {
        var options = _optionsMonitor.CurrentValue;
        if (string.IsNullOrWhiteSpace(options.ApiKey))
        {
            throw new InvalidOperationException("OpenAI API key is not configured.");
        }

        var model = string.IsNullOrWhiteSpace(options.Model) ? OpenAiOptions.DefaultModel : options.Model;
        return new ChatClient(model, options.ApiKey);
    }

    private static string ExtractChatContent(ChatCompletion completion)
    {
        var textSegments = completion.Content
            .Where(part => part.Kind == ChatMessageContentPartKind.Text)
            .Select(part => part.Text)
            .Where(static text => !string.IsNullOrWhiteSpace(text))
            .ToArray();

        return textSegments.Length switch
        {
            0 => "No response.",
            1 => textSegments[0]!,
            _ => string.Join(Environment.NewLine, textSegments)
        };
    }

    private static string BuildSqlPrompt(string naturalLanguageQuery, DatabaseSchema schema, string? enhancedContext = null)
    {
        var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
        var contextSection = !string.IsNullOrEmpty(enhancedContext) 
            ? $"\n\nMemory Context (Previous Similar Queries):\n{enhancedContext}\n"
            : "";
            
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
{schemaJson}{contextSection}

User Request: {naturalLanguageQuery}

Generate ONLY the SQL Server T-SQL query with no explanation or markdown formatting.
""";
    }

    private static string BuildEnhancedSqlPrompt(string naturalLanguageQuery, DatabaseSchema schema, string? enhancedContext = null, IntelligentContext? intelligentContext = null)
    {
        var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
        var contextSection = !string.IsNullOrEmpty(enhancedContext) 
            ? $"\n\nMemory Context (Previous Similar Queries):\n{enhancedContext}\n"
            : "";

        // Build intelligent context sections
        var intelligentContextSection = BuildIntelligentContextSection(intelligentContext);
            
        return $"""
You are an expert Microsoft SQL Server T-SQL generator with advanced contextual awareness. Your task is to convert natural language requests into valid SQL Server queries with PERFECT syntax compliance.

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
{schemaJson}{contextSection}{intelligentContextSection}

User Request: {naturalLanguageQuery}

Generate ONLY the SQL Server T-SQL query with no explanation or markdown formatting.
""";
    }

    private static string BuildIntelligentContextSection(IntelligentContext? context)
    {
        if (context == null || context.ConfidenceScore < 0.3f)
            return "";

        var sections = new List<string>();

        // Similar queries section
        if (context.SimilarQueries.Any())
        {
            var similarQueriesText = string.Join("\n", context.SimilarQueries.Take(3).Select(sq => 
                $"  • \"{sq.UserQuery}\" → {sq.GeneratedSql}"));
            sections.Add($"SIMILAR PAST QUERIES:\n{similarQueriesText}");
        }

        // Schema knowledge section
        if (context.SchemaKnowledge.Any())
        {
            var knowledgeText = string.Join("\n", context.SchemaKnowledge.Take(5).Select(sk => 
                $"  • {sk.TableName}: {sk.BusinessMeaning} ({sk.DataPattern})"));
            sections.Add($"SCHEMA BUSINESS CONTEXT:\n{knowledgeText}");
        }

        // Query patterns section
        if (context.QueryPatterns.Any())
        {
            var patternsText = string.Join("\n", context.QueryPatterns.Take(3).Select(qp => 
                $"  • Pattern: \"{qp.Pattern}\" (Success Rate: {qp.SuccessRate:P0})"));
            sections.Add($"SUCCESSFUL QUERY PATTERNS:\n{patternsText}");
        }

        // Knowledge graph insights
        if (!string.IsNullOrEmpty(context.KnowledgeGraphInsights.BusinessContext))
        {
            sections.Add($"BUSINESS CONTEXT:\n  • {context.KnowledgeGraphInsights.BusinessContext}");
        }

        if (context.KnowledgeGraphInsights.RelatedEntities.Any())
        {
            var relationshipsText = string.Join("\n", context.KnowledgeGraphInsights.RelatedEntities.Take(3).Select(re => 
                $"  • {re.SourceEntity} → {re.TargetEntity} ({re.RelationshipType})"));
            sections.Add($"ENTITY RELATIONSHIPS:\n{relationshipsText}");
        }

        return sections.Any() 
            ? $"\n\nINTELLIGENT CONTEXT (Confidence: {context.ConfidenceScore:P0}):\n{string.Join("\n\n", sections)}\n"
            : "";
    }

    private static string BuildExplainPrompt(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema)
    {
        var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
        var resultsJson = JsonSerializer.Serialize(new
        {
            columns = queryResult.Columns,
            rows = queryResult.Rows,
            rowCount = queryResult.Rows.Count
        }, SerializerOptions);

        return $"""
TASK: Answer the user's question using the query results provided below.

USER QUESTION:
{userQuestion}

SQL QUERY EXECUTED:
{sqlQuery}

QUERY RESULTS:
{resultsJson}

DATABASE SCHEMA:
{schemaJson}

INSTRUCTIONS:
1. Answer the user's question DIRECTLY using the query results
2. Use simple, conversational language
3. Focus on WHAT the data shows, not HOW the query works
4. If results are empty, say "No results found"
5. If results show tables/columns, LIST them clearly
6. Keep it concise (1-3 sentences maximum)

EXAMPLES:
- Question: "Show me all tables" → Answer: "You have 3 tables: Users, Products, and Orders"
- Question: "How many users?" → Answer: "You have 42 users in the database"
- Question: "What are recent orders?" → Answer: "The 5 most recent orders are from customers John, Sarah, Mike, Emma, and David"

DO NOT explain what INFORMATION_SCHEMA is or how SQL works. Just answer the question.
""";
    }

    private static string BuildSuggestionsPrompt(DatabaseSchema schema)
    {
        var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
        return $"""
Given the database schema below, propose three helpful example user requests that would produce useful SQL queries.
Return your answer as a JSON array of strings.

Schema:
{schemaJson}
""";
    }

    private bool TryParseJsonArray(string response, out IReadOnlyList<string> suggestions)
    {
        try
        {
            using var document = JsonDocument.Parse(response);
            if (document.RootElement.ValueKind == JsonValueKind.Array)
            {
                var list = document.RootElement
                    .EnumerateArray()
                    .Where(static element => element.ValueKind == JsonValueKind.String)
                    .Select(static element => element.GetString() ?? string.Empty)
                    .Where(static suggestion => !string.IsNullOrWhiteSpace(suggestion))
                    .ToArray();

                suggestions = list;
                return true;
            }
        }
        catch (JsonException ex)
        {
            _logger.LogDebug(ex, "Failed to parse AI suggestions as JSON.");
        }

        suggestions = Array.Empty<string>();
        return false;
    }

    private static string ComputeStableHash(string input)
    {
        using var sha256 = SHA256.Create();
        var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(hashBytes);
    }
}
