using System;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Models.Memory;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ChatController : ControllerBase
{
    private readonly IAiService _aiService;
    private readonly IDatabaseService _databaseService;
    private readonly IMemoryService _memoryService;
    private readonly IConfiguration _configuration;
    private readonly ChatOptions _chatOptions;
    private readonly ILogger<ChatController> _logger;

    public ChatController(
        IAiService aiService,
        IDatabaseService databaseService,
        IMemoryService memoryService,
        IConfiguration configuration,
        IOptionsSnapshot<ChatOptions> chatOptions,
        ILogger<ChatController> logger)
    {
        _aiService = aiService;
        _databaseService = databaseService;
        _memoryService = memoryService;
        _configuration = configuration;
        _chatOptions = chatOptions.Value;
        _logger = logger;
    }

    public sealed class ChatRequestDto
    {
        public string? Message { get; init; }

        public string? Provider { get; init; }

        public string? ConnectionString { get; init; }
        
        public string? UserId { get; init; }
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] ChatRequestDto request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.Message))
        {
            return BadRequest(new { reply = "Message cannot be empty." });
        }

        var provider = !string.IsNullOrWhiteSpace(request.Provider)
            ? request.Provider
            : _chatOptions.Provider;

        var (connectionString, databaseType) = ResolveConnection(request.ConnectionString);

        try
        {
            // Get or create memory session
            var userId = request.UserId ?? "anonymous";
            var session = await _memoryService.GetOrCreateSessionAsync(userId, connectionString, cancellationToken);

            // Check if this is a simple chat message (no database query needed)
            var isSimpleChat = IsSimpleChatMessage(request.Message);
            
            if (isSimpleChat)
            {
                // Handle simple chat without database operations
                var chatResponse = await _aiService.GetChatResponseAsync(request.Message, provider, cancellationToken).ConfigureAwait(false);
                
                // Add to memory
                var simpleEntry = new MemoryEntry
                {
                    Type = MemoryEntryType.Query,
                    UserQuery = request.Message,
                    AiResponse = chatResponse,
                    WasSuccessful = true
                };
                await _memoryService.AddMemoryEntryAsync(session.SessionId, simpleEntry, cancellationToken);

                return Ok(new
                {
                    reply = chatResponse,
                    sql = (string?)null,
                    columns = new string[0],
                    rows = new object[0][],
                    sessionId = session.SessionId
                });
            }

            // Handle database-related queries
            var schema = await _databaseService.GetSchemaAsync(connectionString, databaseType, cancellationToken).ConfigureAwait(false);

            // Get enhanced context with memory
            var enhancedContext = await _memoryService.GetEnhancedContextAsync(request.Message, schema, connectionString, cancellationToken);

            var sql = await _aiService.GenerateSqlAsync(request.Message, schema, provider, cancellationToken, enhancedContext).ConfigureAwait(false);
            if (string.IsNullOrWhiteSpace(sql))
            {
                // Record failed attempt
                var failedEntry = new MemoryEntry
                {
                    Type = MemoryEntryType.Query,
                    UserQuery = request.Message,
                    GeneratedSql = sql ?? string.Empty,
                    WasSuccessful = false,
                    ErrorMessage = "AI did not return a SQL statement"
                };
                await _memoryService.AddMemoryEntryAsync(session.SessionId, failedEntry, cancellationToken);

                return StatusCode(StatusCodes.Status502BadGateway, new { reply = "AI did not return a SQL statement." });
            }

            QueryResult queryResult;
            string? errorMessage = null;
            bool wasSuccessful = false;

            try
            {
                queryResult = await _databaseService.ExecuteQueryAsync(sql, connectionString, databaseType, cancellationToken).ConfigureAwait(false);
                wasSuccessful = true;

                // Learn from successful query
                await _memoryService.LearnFromSuccessfulQueryAsync(request.Message, sql, schema, queryResult, cancellationToken);
            }
            catch (Exception ex)
            {
                errorMessage = ex.Message;
                queryResult = QueryResult.Empty;
                _logger.LogWarning(ex, "Query execution failed: {Sql}", sql);
            }

            var explanation = await _aiService.ExplainQueryAsync(request.Message, sql, queryResult, schema, provider, cancellationToken).ConfigureAwait(false);
            var reply = string.IsNullOrWhiteSpace(explanation)
                ? $"Executed SQL: {sql}"
                : explanation;

            // Add to memory
            var memoryEntry = new MemoryEntry
            {
                Type = MemoryEntryType.Query,
                UserQuery = request.Message,
                GeneratedSql = sql,
                AiResponse = reply,
                QueryResult = wasSuccessful ? queryResult : null,
                WasSuccessful = wasSuccessful,
                ErrorMessage = errorMessage
            };
            await _memoryService.AddMemoryEntryAsync(session.SessionId, memoryEntry, cancellationToken);

            if (!wasSuccessful)
            {
                return StatusCode(StatusCodes.Status502BadGateway, new 
                { 
                    reply = $"Query execution failed: {errorMessage}",
                    sql,
                    error = errorMessage,
                    sessionId = session.SessionId
                });
            }

            return Ok(new
            {
                reply,
                sql,
                columns = queryResult.Columns,
                rows = queryResult.Rows,
                sessionId = session.SessionId
            });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "AI provider resolution failed.");
            return StatusCode(StatusCodes.Status500InternalServerError, new { reply = ex.Message });
        }
        catch (NotSupportedException ex)
        {
            _logger.LogWarning(ex, "Unsupported database provider requested.");
            return StatusCode(StatusCodes.Status501NotImplemented, new { reply = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Chat request failed.");
            return StatusCode(StatusCodes.Status502BadGateway, new { reply = $"Chat request failed: {ex.Message}" });
        }
    }

    private static bool IsSimpleChatMessage(string message)
    {
        // Keywords that indicate database queries
        var databaseKeywords = new[]
        {
            "select", "show", "list", "find", "get", "fetch", "query", "search",
            "table", "tables", "database", "column", "columns", "record", "records",
            "data", "count", "sum", "average", "group", "order", "where", "join"
        };

        var lowercaseMessage = message.ToLowerInvariant();
        
        // If the message contains database-related keywords, it's not simple chat
        if (databaseKeywords.Any(keyword => lowercaseMessage.Contains(keyword)))
        {
            return false;
        }

        // Simple greetings and conversational messages
        var simplePhrases = new[]
        {
            "hi", "hello", "hey", "good morning", "good afternoon", "good evening",
            "how are you", "what can you do", "help", "thanks", "thank you",
            "yes", "no", "ok", "okay", "test", "testing"
        };

        return simplePhrases.Any(phrase => lowercaseMessage.Contains(phrase)) || lowercaseMessage.Length < 20;
    }

    private (string connectionString, DatabaseType databaseType) ResolveConnection(string? overrideConnectionString)
    {
        var connectionString = !string.IsNullOrWhiteSpace(overrideConnectionString)
            ? overrideConnectionString
            : _configuration.GetConnectionString("SqlServer");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("No connection string is configured.");
        }

        // Determine database type from connection string
        var databaseType = DetermineDatabaseType(connectionString);
        return (connectionString, databaseType);
    }

    private static DatabaseType DetermineDatabaseType(string connectionString)
    {
        var lowerConnectionString = connectionString.ToLowerInvariant();
        
        if (lowerConnectionString.Contains("data source=") && 
            (lowerConnectionString.Contains(".sqlite") || lowerConnectionString.Contains(".db")))
        {
            return DatabaseType.SQLite;
        }
        
        if (lowerConnectionString.Contains("server=") || lowerConnectionString.Contains("data source=") && 
            (lowerConnectionString.Contains("sqlserver") || lowerConnectionString.Contains("mssql")))
        {
            return DatabaseType.SqlServer;
        }
        
        if (lowerConnectionString.Contains("host=") || lowerConnectionString.Contains("server=") && 
            lowerConnectionString.Contains("port="))
        {
            return DatabaseType.PostgreSql;
        }
        
        if (lowerConnectionString.Contains("server=") && lowerConnectionString.Contains("database=") && 
            !lowerConnectionString.Contains("sqlserver"))
        {
            return DatabaseType.MySql;
        }
        
        // Default to SqlServer for backward compatibility
        return DatabaseType.SqlServer;
    }
}