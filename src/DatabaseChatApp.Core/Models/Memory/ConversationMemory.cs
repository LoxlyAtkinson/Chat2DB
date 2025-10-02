using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models.Memory;

/// <summary>
/// Represents a conversation session with memory
/// </summary>
public sealed record ConversationMemory
{
    public Guid SessionId { get; init; } = Guid.NewGuid();
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
    public DateTime LastAccessedAt { get; set; } = DateTime.UtcNow;
    public string UserId { get; init; } = string.Empty;
    public string DatabaseContext { get; init; } = string.Empty; // Connection string or identifier
    public IList<MemoryEntry> Entries { get; init; } = new List<MemoryEntry>();
    public Dictionary<string, object> Metadata { get; init; } = new Dictionary<string, object>();
}

/// <summary>
/// Represents a single memory entry in a conversation
/// </summary>
public sealed record MemoryEntry
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public DateTime Timestamp { get; init; } = DateTime.UtcNow;
    public MemoryEntryType Type { get; init; }
    public string UserQuery { get; init; } = string.Empty;
    public string GeneratedSql { get; init; } = string.Empty;
    public string AiResponse { get; init; } = string.Empty;
    public QueryResult? QueryResult { get; init; }
    public bool WasSuccessful { get; init; }
    public string? ErrorMessage { get; init; }
    public UserFeedback? Feedback { get; init; }
    public float[]? QueryEmbedding { get; init; } // Vector embedding for similarity search
    public Dictionary<string, object> Context { get; init; } = new Dictionary<string, object>();
}

/// <summary>
/// Types of memory entries
/// </summary>
public enum MemoryEntryType
{
    Query,
    Learning,
    SchemaDiscovery,
    UserCorrection,
    SuccessPattern
}

/// <summary>
/// User feedback on AI responses
/// </summary>
public sealed record UserFeedback
{
    public FeedbackType Type { get; init; }
    public int Rating { get; init; } // 1-5 rating
    public string? Comment { get; init; }
    public string? CorrectedSql { get; init; }
    public DateTime ProvidedAt { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// Types of user feedback
/// </summary>
public enum FeedbackType
{
    Positive,
    Negative,
    Correction,
    Clarification
}

/// <summary>
/// Represents learned knowledge about database schemas
/// </summary>
public sealed record SchemaKnowledge
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string DatabaseContext { get; init; } = string.Empty;
    public string TableName { get; init; } = string.Empty;
    public string ColumnName { get; init; } = string.Empty;
    public string DataPattern { get; init; } = string.Empty; // Learned patterns about data
    public string BusinessMeaning { get; init; } = string.Empty; // Business context
    public List<string> CommonQueries { get; init; } = new List<string>();
    public List<string> RelatedEntities { get; init; } = new List<string>();
    public float Confidence { get; init; } // 0.0-1.0 confidence in the knowledge
    public DateTime LearnedAt { get; init; } = DateTime.UtcNow;
    public DateTime LastUsedAt { get; set; } = DateTime.UtcNow;
    public int UsageCount { get; set; } = 0;
}

/// <summary>
/// Represents a learned query pattern
/// </summary>
public sealed record QueryPattern
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Pattern { get; init; } = string.Empty; // Abstract query pattern
    public string SqlTemplate { get; init; } = string.Empty; // SQL template
    public DatabaseType DatabaseType { get; init; }
    public List<string> RequiredTables { get; init; } = new List<string>();
    public List<string> RequiredColumns { get; init; } = new List<string>();
    public float SuccessRate { get; set; } = 0.0f;
    public int UsageCount { get; set; } = 0;
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
    public DateTime LastUsedAt { get; set; } = DateTime.UtcNow;
}