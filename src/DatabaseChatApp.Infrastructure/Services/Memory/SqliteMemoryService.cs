using System;
using System.Collections.Generic;
using System.Data.SQLite;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Models.Memory;
using DatabaseChatApp.Core.Services;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.Memory;

/// <summary>
/// SQLite-based implementation of memory service with vector embeddings
/// </summary>
public sealed class SqliteMemoryService : IMemoryService, IDisposable
{
    private readonly IEmbeddingService _embeddingService;
    private readonly IVectorStore? _vectorStore;
    private readonly IKnowledgeGraphService? _knowledgeGraphService;
    private readonly ILogger<SqliteMemoryService> _logger;
    private readonly string _connectionString;
    private readonly SemaphoreSlim _semaphore = new(1, 1);

    public SqliteMemoryService(
        IEmbeddingService embeddingService,
        ILogger<SqliteMemoryService> logger,
        IVectorStore? vectorStore = null,
        IKnowledgeGraphService? knowledgeGraphService = null,
        string? memoryDatabasePath = null)
    {
        _embeddingService = embeddingService ?? throw new ArgumentNullException(nameof(embeddingService));
        _vectorStore = vectorStore;
        _knowledgeGraphService = knowledgeGraphService;
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));

        var dbPath = memoryDatabasePath ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Chat2DB", "memory.db");
        Directory.CreateDirectory(Path.GetDirectoryName(dbPath)!);
        _connectionString = $"Data Source={dbPath};";

        InitializeDatabaseAsync().GetAwaiter().GetResult();
    }

    private async Task InitializeDatabaseAsync()
    {
        using var connection = new SQLiteConnection(_connectionString);
        await connection.OpenAsync();

        var sql = @"
            -- Conversation sessions
            CREATE TABLE IF NOT EXISTS conversation_sessions (
                session_id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                last_accessed_at TEXT NOT NULL,
                user_id TEXT NOT NULL,
                database_context TEXT NOT NULL,
                metadata TEXT NOT NULL DEFAULT '{}'
            );

            -- Memory entries with embeddings
            CREATE TABLE IF NOT EXISTS memory_entries (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                type INTEGER NOT NULL,
                user_query TEXT NOT NULL,
                generated_sql TEXT NOT NULL DEFAULT '',
                ai_response TEXT NOT NULL DEFAULT '',
                query_result TEXT DEFAULT NULL,
                was_successful INTEGER NOT NULL DEFAULT 0,
                error_message TEXT DEFAULT NULL,
                feedback TEXT DEFAULT NULL,
                query_embedding BLOB DEFAULT NULL,
                context TEXT NOT NULL DEFAULT '{}',
                FOREIGN KEY (session_id) REFERENCES conversation_sessions(session_id) ON DELETE CASCADE
            );

            -- Schema knowledge
            CREATE TABLE IF NOT EXISTS schema_knowledge (
                id TEXT PRIMARY KEY,
                database_context TEXT NOT NULL,
                table_name TEXT NOT NULL,
                column_name TEXT NOT NULL DEFAULT '',
                data_pattern TEXT NOT NULL DEFAULT '',
                business_meaning TEXT NOT NULL DEFAULT '',
                common_queries TEXT NOT NULL DEFAULT '[]',
                related_entities TEXT NOT NULL DEFAULT '[]',
                confidence REAL NOT NULL DEFAULT 0.0,
                learned_at TEXT NOT NULL,
                last_used_at TEXT NOT NULL,
                usage_count INTEGER NOT NULL DEFAULT 0
            );

            -- Query patterns
            CREATE TABLE IF NOT EXISTS query_patterns (
                id TEXT PRIMARY KEY,
                pattern TEXT NOT NULL,
                sql_template TEXT NOT NULL,
                database_type INTEGER NOT NULL,
                required_tables TEXT NOT NULL DEFAULT '[]',
                required_columns TEXT NOT NULL DEFAULT '[]',
                success_rate REAL NOT NULL DEFAULT 0.0,
                usage_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                last_used_at TEXT NOT NULL
            );

            -- Indexes for performance
            CREATE INDEX IF NOT EXISTS idx_memory_entries_session_id ON memory_entries(session_id);
            CREATE INDEX IF NOT EXISTS idx_memory_entries_timestamp ON memory_entries(timestamp);
            CREATE INDEX IF NOT EXISTS idx_memory_entries_type ON memory_entries(type);
            CREATE INDEX IF NOT EXISTS idx_schema_knowledge_database_context ON schema_knowledge(database_context);
            CREATE INDEX IF NOT EXISTS idx_query_patterns_database_type ON query_patterns(database_type);
            CREATE INDEX IF NOT EXISTS idx_conversation_sessions_user_id ON conversation_sessions(user_id);
        ";

        using var command = new SQLiteCommand(sql, connection);
        await command.ExecuteNonQueryAsync();

        _logger.LogInformation("Memory database initialized at {DatabasePath}", _connectionString);
    }

    public async Task<ConversationMemory> GetOrCreateSessionAsync(string userId, string databaseContext, CancellationToken cancellationToken = default)
    {
        await _semaphore.WaitAsync(cancellationToken);
        try
        {
            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            // Try to find existing session for this user and database context
            var findSql = @"
                SELECT session_id, created_at, last_accessed_at, user_id, database_context, metadata 
                FROM conversation_sessions 
                WHERE user_id = @user_id AND database_context = @database_context
                ORDER BY last_accessed_at DESC 
                LIMIT 1";

            using var findCommand = new SQLiteCommand(findSql, connection);
            findCommand.Parameters.AddWithValue("@user_id", userId);
            findCommand.Parameters.AddWithValue("@database_context", databaseContext);

            using var reader = await findCommand.ExecuteReaderAsync(cancellationToken);
            
            if (await reader.ReadAsync(cancellationToken))
            {
                var sessionId = Guid.Parse(reader.GetString(0));
                var conversation = new ConversationMemory
                {
                    SessionId = sessionId,
                    CreatedAt = DateTime.Parse(reader.GetString(1)),
                    LastAccessedAt = DateTime.Parse(reader.GetString(2)),
                    UserId = reader.GetString(3),
                    DatabaseContext = reader.GetString(4),
                    Metadata = JsonSerializer.Deserialize<Dictionary<string, object>>(reader.GetString(5)) ?? new Dictionary<string, object>()
                };

                // Update last accessed time
                await UpdateLastAccessedTimeAsync(connection, sessionId, cancellationToken);
                
                return conversation;
            }

            // Create new session
            var newSessionId = Guid.NewGuid();
            var now = DateTime.UtcNow;
            var newConversation = new ConversationMemory
            {
                SessionId = newSessionId,
                CreatedAt = now,
                LastAccessedAt = now,
                UserId = userId,
                DatabaseContext = databaseContext
            };

            var createSql = @"
                INSERT INTO conversation_sessions (session_id, created_at, last_accessed_at, user_id, database_context, metadata)
                VALUES (@session_id, @created_at, @last_accessed_at, @user_id, @database_context, @metadata)";

            using var createCommand = new SQLiteCommand(createSql, connection);
            createCommand.Parameters.AddWithValue("@session_id", newSessionId.ToString());
            createCommand.Parameters.AddWithValue("@created_at", now.ToString("O"));
            createCommand.Parameters.AddWithValue("@last_accessed_at", now.ToString("O"));
            createCommand.Parameters.AddWithValue("@user_id", userId);
            createCommand.Parameters.AddWithValue("@database_context", databaseContext);
            createCommand.Parameters.AddWithValue("@metadata", JsonSerializer.Serialize(newConversation.Metadata));

            await createCommand.ExecuteNonQueryAsync(cancellationToken);

            _logger.LogInformation("Created new conversation session {SessionId} for user {UserId}", newSessionId, userId);
            return newConversation;
        }
        finally
        {
            _semaphore.Release();
        }
    }

    private async Task UpdateLastAccessedTimeAsync(SQLiteConnection connection, Guid sessionId, CancellationToken cancellationToken)
    {
        var updateSql = "UPDATE conversation_sessions SET last_accessed_at = @timestamp WHERE session_id = @session_id";
        using var updateCommand = new SQLiteCommand(updateSql, connection);
        updateCommand.Parameters.AddWithValue("@timestamp", DateTime.UtcNow.ToString("O"));
        updateCommand.Parameters.AddWithValue("@session_id", sessionId.ToString());
        await updateCommand.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task AddMemoryEntryAsync(Guid sessionId, MemoryEntry entry, CancellationToken cancellationToken = default)
    {
        await _semaphore.WaitAsync(cancellationToken);
        try
        {
            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            // Generate embedding for the user query
            byte[]? embeddingBytes = null;
            if (!string.IsNullOrEmpty(entry.UserQuery))
            {
                try
                {
                    var embedding = await _embeddingService.GenerateEmbeddingAsync(entry.UserQuery, cancellationToken);
                    embeddingBytes = ConvertFloatArrayToBytes(embedding);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to generate embedding for query: {Query}", entry.UserQuery);
                }
            }

            var sql = @"
                INSERT INTO memory_entries (
                    id, session_id, timestamp, type, user_query, generated_sql, 
                    ai_response, query_result, was_successful, error_message, 
                    feedback, query_embedding, context
                ) VALUES (
                    @id, @session_id, @timestamp, @type, @user_query, @generated_sql,
                    @ai_response, @query_result, @was_successful, @error_message,
                    @feedback, @query_embedding, @context
                )";

            using var command = new SQLiteCommand(sql, connection);
            command.Parameters.AddWithValue("@id", entry.Id.ToString());
            command.Parameters.AddWithValue("@session_id", sessionId.ToString());
            command.Parameters.AddWithValue("@timestamp", entry.Timestamp.ToString("O"));
            command.Parameters.AddWithValue("@type", (int)entry.Type);
            command.Parameters.AddWithValue("@user_query", entry.UserQuery);
            command.Parameters.AddWithValue("@generated_sql", entry.GeneratedSql);
            command.Parameters.AddWithValue("@ai_response", entry.AiResponse);
            command.Parameters.AddWithValue("@query_result", entry.QueryResult != null ? JsonSerializer.Serialize(entry.QueryResult) : (object)DBNull.Value);
            command.Parameters.AddWithValue("@was_successful", entry.WasSuccessful ? 1 : 0);
            command.Parameters.AddWithValue("@error_message", entry.ErrorMessage ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@feedback", entry.Feedback != null ? JsonSerializer.Serialize(entry.Feedback) : (object)DBNull.Value);
            command.Parameters.AddWithValue("@query_embedding", embeddingBytes ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@context", JsonSerializer.Serialize(entry.Context));

            await command.ExecuteNonQueryAsync(cancellationToken);

            _logger.LogDebug("Added memory entry {EntryId} to session {SessionId}", entry.Id, sessionId);
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public async Task AddFeedbackAsync(Guid sessionId, Guid entryId, UserFeedback feedback, CancellationToken cancellationToken = default)
    {
        await _semaphore.WaitAsync(cancellationToken);
        try
        {
            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            var sql = @"
                UPDATE memory_entries 
                SET feedback = @feedback 
                WHERE id = @entry_id AND session_id = @session_id";

            using var command = new SQLiteCommand(sql, connection);
            command.Parameters.AddWithValue("@feedback", JsonSerializer.Serialize(feedback));
            command.Parameters.AddWithValue("@entry_id", entryId.ToString());
            command.Parameters.AddWithValue("@session_id", sessionId.ToString());

            var rowsAffected = await command.ExecuteNonQueryAsync(cancellationToken);
            if (rowsAffected == 0)
            {
                _logger.LogWarning("No memory entry found with ID {EntryId} in session {SessionId}", entryId, sessionId);
            }
            else
            {
                _logger.LogDebug("Added feedback to memory entry {EntryId}", entryId);
            }
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public async Task<List<MemoryEntry>> FindSimilarQueriesAsync(string query, string databaseContext, int limit = 5, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(query))
            return new List<MemoryEntry>();

        await _semaphore.WaitAsync(cancellationToken);
        try
        {
            // Generate embedding for the query
            var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(query, cancellationToken);

            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            // Get all memory entries with embeddings for this database context
            var sql = @"
                SELECT me.id, me.session_id, me.timestamp, me.type, me.user_query, 
                       me.generated_sql, me.ai_response, me.query_result, me.was_successful,
                       me.error_message, me.feedback, me.query_embedding, me.context
                FROM memory_entries me
                JOIN conversation_sessions cs ON me.session_id = cs.session_id
                WHERE cs.database_context = @database_context 
                AND me.query_embedding IS NOT NULL
                ORDER BY me.timestamp DESC";

            using var command = new SQLiteCommand(sql, connection);
            command.Parameters.AddWithValue("@database_context", databaseContext);

            var entries = new List<(MemoryEntry Entry, float Similarity)>();

            using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var embeddingBytes = (byte[])reader.GetValue(11); // query_embedding column
                var embedding = ConvertBytesToFloatArray(embeddingBytes);
                var similarity = await _embeddingService.CalculateSimilarityAsync(queryEmbedding, embedding, cancellationToken);

                var entry = new MemoryEntry
                {
                    Id = Guid.Parse(reader.GetString(0)),
                    Timestamp = DateTime.Parse(reader.GetString(2)),
                    Type = (MemoryEntryType)reader.GetInt32(3),
                    UserQuery = reader.GetString(4),
                    GeneratedSql = reader.GetString(5),
                    AiResponse = reader.GetString(6),
                    QueryResult = reader.IsDBNull(7) ? null : JsonSerializer.Deserialize<QueryResult>(reader.GetString(7)),
                    WasSuccessful = reader.GetInt32(8) == 1,
                    ErrorMessage = reader.IsDBNull(9) ? null : reader.GetString(9),
                    Feedback = reader.IsDBNull(10) ? null : JsonSerializer.Deserialize<UserFeedback>(reader.GetString(10)),
                    Context = JsonSerializer.Deserialize<Dictionary<string, object>>(reader.GetString(12)) ?? new Dictionary<string, object>()
                };

                entries.Add((entry, similarity));
            }

            return entries
                .Where(x => x.Similarity > 0.7f) // Only return sufficiently similar queries
                .OrderByDescending(x => x.Similarity)
                .Take(limit)
                .Select(x => x.Entry)
                .ToList();
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public Task LearnFromSuccessfulQueryAsync(string userQuery, string sql, DatabaseSchema schema, QueryResult result, CancellationToken cancellationToken = default)
    {
        // This will be implemented to extract patterns and update knowledge
        // For now, we'll log the successful query for future pattern analysis
        _logger.LogInformation("Learning from successful query: {Query} -> {Sql}", userQuery, sql);
        return Task.CompletedTask;
    }


    public Task<List<SchemaKnowledge>> GetSchemaKnowledgeAsync(string databaseContext, CancellationToken cancellationToken = default)
    {
        // This will be implemented to retrieve schema knowledge
        return Task.FromResult(new List<SchemaKnowledge>());
    }

    public async Task<string> GetEnhancedContextAsync(string userQuery, DatabaseSchema schema, string databaseContext, CancellationToken cancellationToken = default)
    {
        try
        {
            var contextParts = new List<string>();

            // Base schema context
            contextParts.Add($"Database Schema:\n{FormatSchemaForContext(schema)}");

            // 1. Similar queries via vector search (enhanced)
            if (_vectorStore != null)
            {
                try
                {
                    var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(userQuery, cancellationToken);
                    var filters = new Dictionary<string, object> { ["type"] = "query", ["database"] = databaseContext };
                    var vectorResults = await _vectorStore.SearchSimilarAsync(queryEmbedding, 5, filters, cancellationToken);
                    
                    if (vectorResults.Any())
                    {
                        contextParts.Add("Similar queries from vector search:");
                        foreach (var result in vectorResults.Take(3))
                        {
                            var queryText = result.Metadata.TryGetValue("query", out var q) ? q.ToString() : "";
                            var sqlText = result.Metadata.TryGetValue("sql", out var s) ? s.ToString() : "";
                            var score = result.Score;
                            contextParts.Add($"Query (similarity: {score:F2}): \"{queryText}\"\nSQL: {sqlText}");
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to retrieve vector-based similar queries");
                }
            }

            // 2. Related tables/columns via knowledge graph neighborhood
            if (_knowledgeGraphService != null && schema.Tables.Any())
            {
                try
                {
                    // Extract mentioned table names from query
                    var mentionedTables = ExtractTableNamesFromQuery(userQuery, schema);
                    
                    foreach (var tableName in mentionedTables.Take(2)) // Limit to prevent too much context
                    {
                        var neighborhood = await _knowledgeGraphService.GetNeighborhoodAsync(
                            $"table:{databaseContext}:{tableName}", 2, new List<string> { "RELATES_TO", "FOREIGN_KEY" }, cancellationToken);
                        
                        if (neighborhood.NeighborNodes.Any())
                        {
                            contextParts.Add($"Related entities for table '{tableName}':");
                            foreach (var neighbor in neighborhood.NeighborNodes.Take(3))
                            {
                                var nodeType = neighbor.Labels.FirstOrDefault() ?? "unknown";
                                var description = neighbor.Properties.TryGetValue("description", out var desc) ? desc.ToString() : "";
                                contextParts.Add($"- {nodeType}: {(neighbor.Properties.TryGetValue("name", out var name) ? name : neighbor.Id)} {description}");
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to retrieve knowledge graph neighborhood");
                }
            }

            // 3. Fallback to traditional similar queries
            var similarQueries = await FindSimilarQueriesAsync(userQuery, databaseContext, 3, cancellationToken);
            if (similarQueries.Any() && !contextParts.Any(c => c.Contains("Similar queries")))
            {
                contextParts.Add("Similar successful queries from memory:");
                foreach (var similar in similarQueries.Where(q => q.WasSuccessful))
                {
                    contextParts.Add($"Query: \"{similar.UserQuery}\"\nSQL: {similar.GeneratedSql}");
                }
            }

            // 4. Stored semantic profiles (placeholder - would need semantic profiler integration)
            // This would integrate with the semantic profiler results stored separately

            return string.Join("\n\n", contextParts);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating enhanced context for query: {Query}", userQuery);
            return $"Database Schema:\n{FormatSchemaForContext(schema)}";
        }
    }


    private static string FormatSchemaForContext(DatabaseSchema schema)
    {
        var tables = schema.Tables.Select(t =>
            $"Table: {t.Name}\nColumns: {string.Join(", ", t.Columns.Select(c => $"{c.Name} ({c.DataType})"))}");
        return string.Join("\n\n", tables);
    }

    public Task CleanupOldMemoryAsync(TimeSpan retentionPeriod, CancellationToken cancellationToken = default)
    {
        // Implementation for cleaning up old memory entries
        return Task.CompletedTask;
    }

    public Task<MemoryStatistics> GetMemoryStatisticsAsync(CancellationToken cancellationToken = default)
    {
        // Implementation for memory statistics
        return Task.FromResult(new MemoryStatistics());
    }

    public Task<string> ExportMemoryDataAsync(string databaseContext, CancellationToken cancellationToken = default)
    {
        // Implementation for exporting memory data
        return Task.FromResult("{}");
    }

    public Task ImportMemoryDataAsync(string jsonData, CancellationToken cancellationToken = default)
    {
        // Implementation for importing memory data
        return Task.CompletedTask;
    }

    private static byte[] ConvertFloatArrayToBytes(float[] floatArray)
    {
        var bytes = new byte[floatArray.Length * 4];
        Buffer.BlockCopy(floatArray, 0, bytes, 0, bytes.Length);
        return bytes;
    }

    private static float[] ConvertBytesToFloatArray(byte[] bytes)
    {
        var floatArray = new float[bytes.Length / 4];
        Buffer.BlockCopy(bytes, 0, floatArray, 0, bytes.Length);
        return floatArray;
    }

    public async Task UpdateSchemaKnowledgeAsync(string databaseContext, string tableName, string businessContext, CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Updating schema knowledge for table {Table} in database {Database}", tableName, databaseContext);

            // Store in vector store if available
            if (_vectorStore != null)
            {
                var contextText = $"Table: {tableName}. Business context: {businessContext}";
                var embedding = await _embeddingService.GenerateEmbeddingAsync(contextText, cancellationToken);
                
                var vectorMetadata = new Dictionary<string, object>
                {
                    ["type"] = "schema_knowledge",
                    ["database"] = databaseContext,
                    ["table"] = tableName,
                    ["business_context"] = businessContext,
                    ["created_at"] = DateTimeOffset.UtcNow.ToString("O")
                };

                await _vectorStore.StoreEmbeddingAsync($"schema:{databaseContext}:{tableName}", embedding, vectorMetadata, cancellationToken);
            }

            // Store in knowledge graph if available
            if (_knowledgeGraphService != null)
            {
                var tableNode = new DatabaseChatApp.Core.Models.GraphNode(
                    Id: $"table:{databaseContext}:{tableName}",
                    Labels: new List<string> { "Table", "SchemaElement" },
                    Properties: new Dictionary<string, object>
                    {
                        ["name"] = tableName,
                        ["database"] = databaseContext,
                        ["business_context"] = businessContext,
                        ["type"] = "table"
                    },
                    CreatedAt: DateTimeOffset.UtcNow,
                    UpdatedAt: DateTimeOffset.UtcNow,
                    Source: "schema_analysis"
                );

                try
                {
                    await _knowledgeGraphService.CreateNodeAsync(tableNode, cancellationToken);
                }
                catch
                {
                    // Node might already exist, try to update it
                    await _knowledgeGraphService.UpdateNodeAsync(tableNode.Id, tableNode.Properties, cancellationToken);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating schema knowledge for table {Table}", tableName);
            // Don't throw - this is supplementary functionality
        }
    }

    public async Task<List<string>> GetQuerySuggestionsAsync(string partialQuery, string databaseContext, CancellationToken cancellationToken = default)
    {
        try
        {
            const int maxSuggestions = 5;
            var suggestions = new List<string>();

            // Get suggestions from vector similarities
            if (_vectorStore != null && !string.IsNullOrWhiteSpace(partialQuery))
            {
                try
                {
                    var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(partialQuery, cancellationToken);
                    var filters = new Dictionary<string, object> { ["type"] = "query", ["database"] = databaseContext };
                    var vectorResults = await _vectorStore.SearchSimilarAsync(queryEmbedding, maxSuggestions * 2, filters, cancellationToken);

                    foreach (var result in vectorResults)
                    {
                        if (result.Metadata.TryGetValue("query", out var queryObj) && queryObj != null)
                        {
                            var query = queryObj.ToString();
                            if (!string.IsNullOrWhiteSpace(query) && !suggestions.Contains(query) && result.Score > 0.7f)
                            {
                                suggestions.Add(query);
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get vector-based query suggestions");
                }
            }

            // Get suggestions from learned patterns (traditional memory)
            if (suggestions.Count < maxSuggestions)
            {
                var memorySuggestions = await FindSimilarQueriesAsync(partialQuery, databaseContext, maxSuggestions - suggestions.Count, cancellationToken);
                foreach (var similar in memorySuggestions.Where(q => q.WasSuccessful))
                {
                    if (!suggestions.Contains(similar.UserQuery))
                    {
                        suggestions.Add(similar.UserQuery);
                    }
                }
            }

            return suggestions.Take(maxSuggestions).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting query suggestions for partial query: {Query}", partialQuery);
            return new List<string>();
        }
    }

    private static List<string> ExtractTableNamesFromQuery(string query, DatabaseSchema schema)
    {
        var mentionedTables = new List<string>();
        var queryLower = query.ToLowerInvariant();

        foreach (var table in schema.Tables)
        {
            if (queryLower.Contains(table.Name.ToLowerInvariant()))
            {
                mentionedTables.Add(table.Name);
            }
        }

        return mentionedTables;
    }

    // Intelligent Context Generation Methods
    public async Task<IntelligentContext> GenerateIntelligentContextAsync(
        string userQuery, 
        DatabaseSchema schema, 
        string databaseContext,
        CancellationToken cancellationToken = default)
    {
        var context = new IntelligentContext
        {
            UserQuery = userQuery,
            DatabaseContext = databaseContext,
            GeneratedAt = DateTime.UtcNow
        };

        try
        {
            // Get similar queries from memory
            var similarQueries = await FindSimilarQueriesAsync(userQuery, databaseContext, 5, cancellationToken);
            context.SimilarQueries = similarQueries.Where(q => q.WasSuccessful).ToList();

            // Extract mentioned entities from query
            context.MentionedTables = ExtractTableNamesFromQuery(userQuery, schema);
            
            // Get relevant schema knowledge
            context.SchemaKnowledge = await GetRelevantSchemaKnowledgeAsync(
                userQuery, databaseContext, context.MentionedTables, cancellationToken);

            // Get query patterns
            context.QueryPatterns = await GetRelevantQueryPatternsAsync(
                userQuery, schema.DatabaseType, cancellationToken);

            // Use vector search if available
            if (_vectorStore != null)
            {
                context.VectorSearchResults = await PerformVectorSearchAsync(userQuery, 10, cancellationToken);
            }

            // Use knowledge graph if available
            if (_knowledgeGraphService != null && context.MentionedTables.Any())
            {
                context.KnowledgeGraphInsights = await GetKnowledgeGraphInsightsAsync(
                    context.MentionedTables, databaseContext, cancellationToken);
            }

            // Calculate confidence scores
            context.ConfidenceScore = CalculateContextConfidence(context);
            
            _logger.LogDebug(
                "Generated intelligent context for query '{Query}' with confidence {Confidence}",
                userQuery, context.ConfidenceScore);

            return context;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate intelligent context for query: {Query}", userQuery);
            return context;
        }
    }

    private async Task<List<SchemaKnowledge>> GetRelevantSchemaKnowledgeAsync(
        string userQuery, 
        string databaseContext, 
        List<string> mentionedTables,
        CancellationToken cancellationToken)
    {
        var knowledge = new List<SchemaKnowledge>();
        
        try
        {
            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            var queryLower = userQuery.ToLowerInvariant();
            var sql = @"
                SELECT id, database_context, table_name, column_name, data_pattern, 
                       business_meaning, common_queries, related_entities, confidence,
                       learned_at, last_used_at, usage_count
                FROM schema_knowledge 
                WHERE database_context = @database_context
                  AND (table_name IN (" + string.Join(",", mentionedTables.Select((_, i) => $"@table_{i}")) + @")
                       OR business_meaning LIKE '%' || @query || '%'
                       OR data_pattern LIKE '%' || @query || '%')
                ORDER BY confidence DESC, usage_count DESC
                LIMIT 20";

            using var command = new SQLiteCommand(sql, connection);
            command.Parameters.AddWithValue("@database_context", databaseContext);
            command.Parameters.AddWithValue("@query", queryLower);
            
            for (int i = 0; i < mentionedTables.Count; i++)
            {
                command.Parameters.AddWithValue($"@table_{i}", mentionedTables[i]);
            }

            using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                knowledge.Add(new SchemaKnowledge
                {
                    Id = Guid.Parse(reader.GetString(0)),
                    DatabaseContext = reader.GetString(1),
                    TableName = reader.GetString(2),
                    ColumnName = reader.GetString(3),
                    DataPattern = reader.GetString(4),
                    BusinessMeaning = reader.GetString(5),
                    CommonQueries = JsonSerializer.Deserialize<List<string>>(reader.GetString(6)) ?? new List<string>(),
                    RelatedEntities = JsonSerializer.Deserialize<List<string>>(reader.GetString(7)) ?? new List<string>(),
                    Confidence = reader.GetFloat(8),
                    LearnedAt = DateTime.Parse(reader.GetString(9)),
                    LastUsedAt = DateTime.Parse(reader.GetString(10)),
                    UsageCount = reader.GetInt32(11)
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get relevant schema knowledge");
        }

        return knowledge;
    }

    private async Task<List<QueryPattern>> GetRelevantQueryPatternsAsync(
        string userQuery, 
        DatabaseType databaseType,
        CancellationToken cancellationToken)
    {
        var patterns = new List<QueryPattern>();
        
        try
        {
            using var connection = new SQLiteConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);

            var sql = @"
                SELECT id, pattern, sql_template, database_type, required_tables,
                       required_columns, success_rate, usage_count, created_at, last_used_at
                FROM query_patterns 
                WHERE database_type = @database_type
                  AND success_rate > 0.5
                ORDER BY success_rate DESC, usage_count DESC
                LIMIT 10";

            using var command = new SQLiteCommand(sql, connection);
            command.Parameters.AddWithValue("@database_type", (int)databaseType);

            using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var pattern = new QueryPattern
                {
                    Id = Guid.Parse(reader.GetString(0)),
                    Pattern = reader.GetString(1),
                    SqlTemplate = reader.GetString(2),
                    DatabaseType = (DatabaseType)reader.GetInt32(3),
                    RequiredTables = JsonSerializer.Deserialize<List<string>>(reader.GetString(4)) ?? new List<string>(),
                    RequiredColumns = JsonSerializer.Deserialize<List<string>>(reader.GetString(5)) ?? new List<string>(),
                    SuccessRate = reader.GetFloat(6),
                    UsageCount = reader.GetInt32(7),
                    CreatedAt = DateTime.Parse(reader.GetString(8)),
                    LastUsedAt = DateTime.Parse(reader.GetString(9))
                };

                // Calculate pattern match score
                var matchScore = CalculatePatternMatchScore(userQuery, pattern.Pattern);
                if (matchScore > 0.3f) // Only include patterns with reasonable match
                {
                    patterns.Add(pattern);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get relevant query patterns");
        }

        return patterns.OrderByDescending(p => p.SuccessRate).ToList();
    }

    private async Task<List<VectorSearchResult>> PerformVectorSearchAsync(
        string query, 
        int topK, 
        CancellationToken cancellationToken)
    {
        if (_vectorStore == null)
            return new List<VectorSearchResult>();

        try
        {
            var embedding = await _embeddingService.GenerateEmbeddingAsync(query, cancellationToken);
            // TODO: Fix vector store interface - SearchAsync method missing
            // return await _vectorStore.SearchAsync(embedding, topK, cancellationToken);
            _logger.LogWarning("Vector store SearchAsync method not implemented yet");
            return new List<VectorSearchResult>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to perform vector search");
            return new List<VectorSearchResult>();
        }
    }

    private async Task<KnowledgeGraphInsights> GetKnowledgeGraphInsightsAsync(
        List<string> tableNames, 
        string databaseContext,
        CancellationToken cancellationToken)
    {
        if (_knowledgeGraphService == null)
            return new KnowledgeGraphInsights();

        try
        {
            var insights = new KnowledgeGraphInsights();
            
            // Get relationships between mentioned tables
            foreach (var tableName in tableNames)
            {
                // TODO: Fix knowledge graph service interface - GetRelatedEntitiesAsync method missing
                // var relationships = await _knowledgeGraphService.GetRelatedEntitiesAsync(
                //     tableName, databaseContext, 2, cancellationToken);
                // insights.RelatedEntities.AddRange(relationships);
                _logger.LogWarning("Knowledge graph GetRelatedEntitiesAsync method not implemented yet");
            }

            // Get business context from knowledge graph
            // TODO: Fix knowledge graph service interface - GetBusinessContextAsync method missing
            // insights.BusinessContext = await _knowledgeGraphService.GetBusinessContextAsync(
            //     tableNames, databaseContext, cancellationToken);
            _logger.LogWarning("Knowledge graph GetBusinessContextAsync method not implemented yet");

            return insights;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to get knowledge graph insights");
            return new KnowledgeGraphInsights();
        }
    }

    private static float CalculatePatternMatchScore(string userQuery, string pattern)
    {
        var queryWords = userQuery.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var patternWords = pattern.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);

        var matches = queryWords.Count(qw => patternWords.Any(pw => pw.Contains(qw) || qw.Contains(pw)));
        return (float)matches / Math.Max(queryWords.Length, patternWords.Length);
    }

    private static float CalculateContextConfidence(IntelligentContext context)
    {
        float confidence = 0.5f; // Base confidence

        // Boost confidence based on similar queries
        if (context.SimilarQueries.Any())
        {
            confidence += 0.2f;
            if (context.SimilarQueries.Count >= 3)
                confidence += 0.1f;
        }

        // Boost confidence based on schema knowledge
        if (context.SchemaKnowledge.Any())
        {
            confidence += 0.2f;
            var avgSchemaConfidence = context.SchemaKnowledge.Average(sk => sk.Confidence);
            confidence += avgSchemaConfidence * 0.1f;
        }

        // Boost confidence based on query patterns
        if (context.QueryPatterns.Any())
        {
            confidence += 0.1f;
            var avgPatternSuccess = context.QueryPatterns.Average(qp => qp.SuccessRate);
            confidence += avgPatternSuccess * 0.1f;
        }

        // Boost confidence based on vector search results
        if (context.VectorSearchResults.Any())
        {
            confidence += 0.1f;
            var avgVectorScore = context.VectorSearchResults.Average(vsr => vsr.Score);
            confidence += avgVectorScore * 0.1f;
        }

        return Math.Min(1.0f, confidence); // Cap at 1.0
    }

    public async Task LearnFromSuccessfulQueryAsync(
        string userQuery,
        string generatedSql,
        DatabaseSchema schema,
        string databaseContext,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // Extract and store schema knowledge
            await ExtractAndStoreSchemaKnowledgeAsync(userQuery, generatedSql, schema, databaseContext, cancellationToken);
            
            // Update query patterns
            await UpdateQueryPatternsAsync(userQuery, generatedSql, schema.DatabaseType, cancellationToken);
            
            _logger.LogDebug("Learned from successful query: {Query}", userQuery);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to learn from successful query: {Query}", userQuery);
        }
    }

    private async Task ExtractAndStoreSchemaKnowledgeAsync(
        string userQuery,
        string generatedSql,
        DatabaseSchema schema,
        string databaseContext,
        CancellationToken cancellationToken)
    {
        // This is a simplified implementation - in production, you'd use more sophisticated analysis
        var mentionedTables = ExtractTableNamesFromQuery(userQuery, schema);
        
        foreach (var tableName in mentionedTables)
        {
            var knowledge = new SchemaKnowledge
            {
                Id = Guid.NewGuid(),
                DatabaseContext = databaseContext,
                TableName = tableName,
                ColumnName = "",
                DataPattern = ExtractDataPattern(userQuery, generatedSql),
                BusinessMeaning = ExtractBusinessMeaning(userQuery, tableName),
                CommonQueries = new List<string> { userQuery },
                RelatedEntities = mentionedTables.Where(t => t != tableName).ToList(),
                Confidence = 0.7f,
                LearnedAt = DateTime.UtcNow,
                LastUsedAt = DateTime.UtcNow,
                UsageCount = 1
            };

            await StoreSchemaKnowledgeAsync(knowledge, cancellationToken);
        }
    }

    private async Task StoreSchemaKnowledgeAsync(SchemaKnowledge knowledge, CancellationToken cancellationToken)
    {
        using var connection = new SQLiteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        var sql = @"
            INSERT OR REPLACE INTO schema_knowledge 
            (id, database_context, table_name, column_name, data_pattern, business_meaning, 
             common_queries, related_entities, confidence, learned_at, last_used_at, usage_count)
            VALUES 
            (@id, @database_context, @table_name, @column_name, @data_pattern, @business_meaning,
             @common_queries, @related_entities, @confidence, @learned_at, @last_used_at, @usage_count)";

        using var command = new SQLiteCommand(sql, connection);
        command.Parameters.AddWithValue("@id", knowledge.Id.ToString());
        command.Parameters.AddWithValue("@database_context", knowledge.DatabaseContext);
        command.Parameters.AddWithValue("@table_name", knowledge.TableName);
        command.Parameters.AddWithValue("@column_name", knowledge.ColumnName);
        command.Parameters.AddWithValue("@data_pattern", knowledge.DataPattern);
        command.Parameters.AddWithValue("@business_meaning", knowledge.BusinessMeaning);
        command.Parameters.AddWithValue("@common_queries", JsonSerializer.Serialize(knowledge.CommonQueries));
        command.Parameters.AddWithValue("@related_entities", JsonSerializer.Serialize(knowledge.RelatedEntities));
        command.Parameters.AddWithValue("@confidence", knowledge.Confidence);
        command.Parameters.AddWithValue("@learned_at", knowledge.LearnedAt.ToString("O"));
        command.Parameters.AddWithValue("@last_used_at", knowledge.LastUsedAt.ToString("O"));
        command.Parameters.AddWithValue("@usage_count", knowledge.UsageCount);

        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private async Task UpdateQueryPatternsAsync(
        string userQuery,
        string generatedSql,
        DatabaseType databaseType,
        CancellationToken cancellationToken)
    {
        var pattern = ExtractQueryPattern(userQuery);
        var sqlTemplate = GeneralizeSqlTemplate(generatedSql);

        var queryPattern = new QueryPattern
        {
            Id = Guid.NewGuid(),
            Pattern = pattern,
            SqlTemplate = sqlTemplate,
            DatabaseType = databaseType,
            RequiredTables = ExtractTablesFromSql(generatedSql),
            RequiredColumns = ExtractColumnsFromSql(generatedSql),
            SuccessRate = 1.0f,
            UsageCount = 1,
            CreatedAt = DateTime.UtcNow,
            LastUsedAt = DateTime.UtcNow
        };

        await StoreQueryPatternAsync(queryPattern, cancellationToken);
    }

    private async Task StoreQueryPatternAsync(QueryPattern pattern, CancellationToken cancellationToken)
    {
        using var connection = new SQLiteConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        var sql = @"
            INSERT OR REPLACE INTO query_patterns 
            (id, pattern, sql_template, database_type, required_tables, required_columns,
             success_rate, usage_count, created_at, last_used_at)
            VALUES 
            (@id, @pattern, @sql_template, @database_type, @required_tables, @required_columns,
             @success_rate, @usage_count, @created_at, @last_used_at)";

        using var command = new SQLiteCommand(sql, connection);
        command.Parameters.AddWithValue("@id", pattern.Id.ToString());
        command.Parameters.AddWithValue("@pattern", pattern.Pattern);
        command.Parameters.AddWithValue("@sql_template", pattern.SqlTemplate);
        command.Parameters.AddWithValue("@database_type", (int)pattern.DatabaseType);
        command.Parameters.AddWithValue("@required_tables", JsonSerializer.Serialize(pattern.RequiredTables));
        command.Parameters.AddWithValue("@required_columns", JsonSerializer.Serialize(pattern.RequiredColumns));
        command.Parameters.AddWithValue("@success_rate", pattern.SuccessRate);
        command.Parameters.AddWithValue("@usage_count", pattern.UsageCount);
        command.Parameters.AddWithValue("@created_at", pattern.CreatedAt.ToString("O"));
        command.Parameters.AddWithValue("@last_used_at", pattern.LastUsedAt.ToString("O"));

        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    // Helper methods for pattern extraction
    private static string ExtractDataPattern(string userQuery, string generatedSql)
    {
        // Simplified pattern extraction - in production, use more sophisticated analysis
        if (userQuery.ToLowerInvariant().Contains("count"))
            return "aggregation:count";
        if (userQuery.ToLowerInvariant().Contains("sum") || userQuery.ToLowerInvariant().Contains("total"))
            return "aggregation:sum";
        if (userQuery.ToLowerInvariant().Contains("average") || userQuery.ToLowerInvariant().Contains("avg"))
            return "aggregation:average";
        if (generatedSql.ToLowerInvariant().Contains("join"))
            return "relationship:join";
        if (generatedSql.ToLowerInvariant().Contains("where"))
            return "filter:conditional";
        
        return "query:basic";
    }

    private static string ExtractBusinessMeaning(string userQuery, string tableName)
    {
        // Simplified business meaning extraction
        var queryLower = userQuery.ToLowerInvariant();
        if (queryLower.Contains("customer") || queryLower.Contains("client"))
            return "customer-related data";
        if (queryLower.Contains("order") || queryLower.Contains("purchase"))
            return "transaction data";
        if (queryLower.Contains("product") || queryLower.Contains("item"))
            return "product information";
        if (queryLower.Contains("sales") || queryLower.Contains("revenue"))
            return "sales analytics";
        
        return $"data from {tableName} table";
    }

    private static string ExtractQueryPattern(string userQuery)
    {
        // Extract a generalized pattern from the user query
        var words = userQuery.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var pattern = string.Join(" ", words.Take(5)); // First 5 words as pattern
        return pattern;
    }

    private static string GeneralizeSqlTemplate(string sql)
    {
        // Generalize SQL by replacing specific values with placeholders
        return sql; // Simplified - in production, implement proper generalization
    }

    private static List<string> ExtractTablesFromSql(string sql)
    {
        // Extract table names from SQL - simplified implementation
        var tables = new List<string>();
        // Implementation would parse SQL to extract table names
        return tables;
    }

    private static List<string> ExtractColumnsFromSql(string sql)
    {
        // Extract column names from SQL - simplified implementation
        var columns = new List<string>();
        // Implementation would parse SQL to extract column names
        return columns;
    }

    public async Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken cancellationToken = default)
    {
        return await _embeddingService.GenerateEmbeddingAsync(text, cancellationToken);
    }

    public void Dispose()
    {
        _semaphore?.Dispose();
    }
}