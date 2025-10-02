using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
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

namespace DatabaseChatApp.Infrastructure.Services.Ai;

public sealed class OllamaAiProvider : IAiProvider
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = false
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IOptionsMonitor<OllamaOptions> _optionsMonitor;
    private readonly ILogger<OllamaAiProvider> _logger;
    private readonly SqlServerSyntaxValidator _syntaxValidator;
    private readonly IVectorStore? _vectorStore;
    private readonly IEmbeddingService? _embeddingService;
    private readonly IMemoryService? _memoryService;

    public OllamaAiProvider(
        IHttpClientFactory httpClientFactory,
        IOptionsMonitor<OllamaOptions> optionsMonitor,
        ILogger<OllamaAiProvider> logger,
        SqlServerSyntaxValidator syntaxValidator,
        IVectorStore? vectorStore = null,
        IEmbeddingService? embeddingService = null,
        IMemoryService? memoryService = null)
    {
        _httpClientFactory = httpClientFactory;
        _optionsMonitor = optionsMonitor;
        _logger = logger;
        _syntaxValidator = syntaxValidator;
        _vectorStore = vectorStore;
        _embeddingService = embeddingService;
        _memoryService = memoryService;
    }

    public string Name => "Ollama";

    public Task<string> GetChatResponseAsync(string message, CancellationToken cancellationToken = default)
        => InvokeModelAsync(message, cancellationToken);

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
        var rawSql = await InvokeModelAsync(prompt, cancellationToken);
        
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
        return InvokeModelAsync(prompt, cancellationToken);
    }

    public async Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, CancellationToken cancellationToken = default)
    {
        var prompt = BuildSuggestionsPrompt(schema);
        var response = await InvokeModelAsync(prompt, cancellationToken);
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

    private async Task<string> InvokeModelAsync(string prompt, CancellationToken cancellationToken)
    {
        var options = _optionsMonitor.CurrentValue;
        if (string.IsNullOrWhiteSpace(options.BaseUrl))
        {
            throw new InvalidOperationException("Ollama base URL is not configured.");
        }

        var model = string.IsNullOrWhiteSpace(options.Model) ? OllamaOptions.DefaultModel : options.Model;
        var requestPayload = JsonSerializer.Serialize(new
        {
            model,
            prompt,
            stream = false
        }, SerializerOptions);

        var client = _httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
        
        try
        {
            using var requestContent = new StringContent(requestPayload, Encoding.UTF8, "application/json");
            using var response = await client.PostAsync(CombineUrl(options.BaseUrl, "/api/generate"), requestContent, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var statusCode = (int)response.StatusCode;
                var errorPayload = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning("Ollama returned status {StatusCode}: {Message}", statusCode, errorPayload);
                throw new InvalidOperationException($"Ollama request failed with status {statusCode}.");
            }

            var json = await response.Content.ReadAsStringAsync(cancellationToken);
            using var document = JsonDocument.Parse(json);
            if (document.RootElement.TryGetProperty("response", out var responseElement) && responseElement.ValueKind == JsonValueKind.String)
            {
                return responseElement.GetString() ?? "No response.";
            }

            throw new InvalidOperationException("Unexpected Ollama response payload.");
        }
        catch (TaskCanceledException ex) when (ex.InnerException is TimeoutException)
        {
            _logger.LogWarning("Ollama request timed out after {TimeoutSeconds} seconds", options.TimeoutSeconds);
            throw new InvalidOperationException($"Ollama request timed out after {options.TimeoutSeconds} seconds. The AI model may be processing a complex request. Please try again or consider simplifying your query.");
        }
        catch (TaskCanceledException ex) when (cancellationToken.IsCancellationRequested)
        {
            _logger.LogInformation("Ollama request was cancelled by user");
            throw new OperationCanceledException("Request was cancelled", ex, cancellationToken);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "Network error communicating with Ollama");
            throw new InvalidOperationException($"Failed to communicate with Ollama: {ex.Message}. Please ensure Ollama is running and accessible.");
        }
    }

    private static string CombineUrl(string baseUrl, string path)
    {
        if (string.IsNullOrWhiteSpace(baseUrl))
        {
            return path;
        }

        return baseUrl.TrimEnd('/') + path;
    }

    private static string BuildSqlPrompt(string naturalLanguageQuery, DatabaseSchema schema, string? enhancedContext = null)
    {
        var schemaJson = JsonSerializer.Serialize(schema, SerializerOptions);
        var contextSection = !string.IsNullOrEmpty(enhancedContext) 
            ? $"\n\nMemory Context (Previous Similar Queries):\n{enhancedContext}\n"
            : "";
            
        return $"""
TASK: Generate a Microsoft SQL Server T-SQL query from the natural language request below.

MANDATORY SYNTAX RULES - NO EXCEPTIONS:
1. Use square brackets [ColumnName] for ALL identifiers with spaces, reserved words, or special characters
2. ABSOLUTELY NEVER use backticks (`) - SQL Server does not support them
3. Use TOP N syntax instead of LIMIT N
4. Use only SQL Server T-SQL functions and syntax
5. Ensure complete Microsoft SQL Server compatibility

EXAMPLE CORRECT SYNTAX:
- SELECT [ProductName], [Price] FROM [Products] WHERE [CategoryId] = 1
- SELECT TOP 5 [CustomerName] FROM [Customers] ORDER BY [LastOrderDate] DESC
- SELECT c.[Name], SUM(o.[Total]) FROM [Customers] c JOIN [Orders] o ON c.[Id] = o.[CustomerId]
- SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE'

FORBIDDEN SYNTAX - NEVER USE:
- Backticks: SELECT `column` FROM `table`
- MySQL LIMIT: SELECT * FROM table LIMIT 10
- Selecting from sqlite_master or using PRAGMA statements
- Non-SQL Server functions

Schema Information:
{schemaJson}{contextSection}

Natural Language Request:
{naturalLanguageQuery}

Response Format: Return ONLY the SQL Server T-SQL statement, no explanations.

When asked to list database objects, use INFORMATION_SCHEMA views (e.g., INFORMATION_SCHEMA.TABLES) and never SQLite system tables.
""";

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
Given this schema, provide three helpful example analytics questions.
Respond as a JSON array of short strings.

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
            _logger.LogDebug(ex, "Failed to parse Ollama suggestions as JSON.");
        }

        suggestions = Array.Empty<string>();
        return false;
    }

    private static string ComputeStableHash(string input)
    {
        using var sha256 = System.Security.Cryptography.SHA256.Create();
        var hash = sha256.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(hash)[..16]; // First 16 chars for shorter hash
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
TASK: Generate a Microsoft SQL Server T-SQL query from the natural language request below.

MANDATORY SYNTAX RULES - NO EXCEPTIONS:
1. Use square brackets [ColumnName] for ALL identifiers with spaces, reserved words, or special characters
2. ABSOLUTELY NEVER use backticks (`) - SQL Server does not support them
3. Use TOP N syntax instead of LIMIT N
4. Use only SQL Server T-SQL functions and syntax
5. Ensure complete Microsoft SQL Server compatibility

EXAMPLE CORRECT SYNTAX:
- SELECT [ProductName], [Price] FROM [Products] WHERE [CategoryId] = 1
- SELECT TOP 5 [CustomerName] FROM [Customers] ORDER BY [LastOrderDate] DESC
- SELECT c.[Name], SUM(o.[Total]) FROM [Customers] c JOIN [Orders] o ON c.[Id] = o.[CustomerId]
- SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE'

FORBIDDEN SYNTAX - NEVER USE:
- Backticks: SELECT `column` FROM `table`
- MySQL LIMIT: SELECT * FROM table LIMIT 10
- Selecting from sqlite_master or using PRAGMA statements
- Non-SQL Server functions

Schema Information:
{schemaJson}{contextSection}{intelligentContextSection}

Natural Language Request:
{naturalLanguageQuery}

Response Format: Return ONLY the SQL Server T-SQL statement, no explanations.

When asked to list database objects, use INFORMATION_SCHEMA views (e.g., INFORMATION_SCHEMA.TABLES) and never SQLite system tables.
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
}
