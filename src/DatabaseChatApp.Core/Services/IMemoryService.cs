using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Models.Memory;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Service for managing LLM memory and learning
/// </summary>
public interface IMemoryService
{
    /// <summary>
    /// Creates or retrieves a conversation memory session
    /// </summary>
    Task<ConversationMemory> GetOrCreateSessionAsync(string userId, string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds a new memory entry to a session
    /// </summary>
    Task AddMemoryEntryAsync(Guid sessionId, MemoryEntry entry, CancellationToken cancellationToken = default);

    /// <summary>
    /// Records user feedback for learning
    /// </summary>
    Task AddFeedbackAsync(Guid sessionId, Guid entryId, UserFeedback feedback, CancellationToken cancellationToken = default);

    /// <summary>
    /// Retrieves similar queries from memory for context
    /// </summary>
    Task<List<MemoryEntry>> FindSimilarQueriesAsync(string query, string databaseContext, int limit = 5, CancellationToken cancellationToken = default);

    /// <summary>
    /// Learns from successful query patterns
    /// </summary>
    Task LearnFromSuccessfulQueryAsync(string userQuery, string sql, DatabaseSchema schema, QueryResult result, CancellationToken cancellationToken = default);

    /// <summary>
    /// Gets query suggestions based on learned patterns
    /// </summary>
    Task<List<string>> GetQuerySuggestionsAsync(string partialQuery, string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Updates schema knowledge from user interactions
    /// </summary>
    Task UpdateSchemaKnowledgeAsync(string databaseContext, string tableName, string businessContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Gets learned schema knowledge for better AI context
    /// </summary>
    Task<List<SchemaKnowledge>> GetSchemaKnowledgeAsync(string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Generates enhanced AI context with memory
    /// </summary>
    Task<string> GetEnhancedContextAsync(string userQuery, DatabaseSchema schema, string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Generates intelligent context with memory patterns and detailed analysis
    /// </summary>
    Task<IntelligentContext> GenerateIntelligentContextAsync(string userQuery, DatabaseSchema schema, string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Cleans up old memory entries
    /// </summary>
    Task CleanupOldMemoryAsync(TimeSpan retentionPeriod, CancellationToken cancellationToken = default);

    /// <summary>
    /// Gets memory statistics for monitoring
    /// </summary>
    Task<MemoryStatistics> GetMemoryStatisticsAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Exports memory data for backup or analysis
    /// </summary>
    Task<string> ExportMemoryDataAsync(string databaseContext, CancellationToken cancellationToken = default);

    /// <summary>
    /// Imports memory data from backup
    /// </summary>
    Task ImportMemoryDataAsync(string jsonData, CancellationToken cancellationToken = default);

    /// <summary>
    /// Generates an embedding vector for the given text
    /// </summary>
    /// <param name="text">Text to generate embedding for</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Embedding vector as float array</returns>
    Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken cancellationToken = default);
}

/// <summary>
/// Memory service statistics
/// </summary>
public sealed record MemoryStatistics
{
    public int TotalSessions { get; init; }
    public int TotalEntries { get; init; }
    public int TotalPatterns { get; init; }
    public int TotalSchemaKnowledge { get; init; }
    public float AverageSuccessRate { get; init; }
    public DateTime OldestEntry { get; init; }
    public DateTime LastCleanup { get; init; }
    public Dictionary<string, int> DatabaseContextCounts { get; init; } = new Dictionary<string, int>();
    public Dictionary<MemoryEntryType, int> EntryTypeCounts { get; init; } = new Dictionary<MemoryEntryType, int>();
}