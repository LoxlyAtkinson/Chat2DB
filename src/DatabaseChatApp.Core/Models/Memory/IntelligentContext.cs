using System;
using System.Collections.Generic;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Models.Memory;

/// <summary>
/// Intelligent context generated for query processing with AI-enhanced insights
/// </summary>
public class IntelligentContext
{
    public string UserQuery { get; set; } = string.Empty;
    public string DatabaseContext { get; set; } = string.Empty;
    public DateTime GeneratedAt { get; set; }
    public float ConfidenceScore { get; set; }
    
    // Memory-based insights
    public List<MemoryEntry> SimilarQueries { get; set; } = new();
    public List<string> MentionedTables { get; set; } = new();
    
    // Schema knowledge insights
    public List<SchemaKnowledge> SchemaKnowledge { get; set; } = new();
    public List<QueryPattern> QueryPatterns { get; set; } = new();
    
    // Vector search results
    public List<VectorSearchResult> VectorSearchResults { get; set; } = new();
    
    // Knowledge graph insights
    public KnowledgeGraphInsights KnowledgeGraphInsights { get; set; } = new();
    
    // Contextual recommendations
    public List<string> RecommendedQueries { get; set; } = new();
    public List<string> PotentialConcerns { get; set; } = new();
    public Dictionary<string, object> Metadata { get; set; } = new();
}


/// <summary>
/// Knowledge graph insights for contextual understanding
/// </summary>
public class KnowledgeGraphInsights
{
    public List<GraphRelationship> RelatedEntities { get; set; } = new();
    public string BusinessContext { get; set; } = string.Empty;
    public List<string> SemanticConnections { get; set; } = new();
    public Dictionary<string, float> EntityImportance { get; set; } = new();
}

/// <summary>
/// Graph relationship between entities
/// </summary>
public class GraphRelationship
{
    public Guid Id { get; set; }
    public string SourceEntity { get; set; } = string.Empty;
    public string TargetEntity { get; set; } = string.Empty;
    public string RelationshipType { get; set; } = string.Empty;
    public float Confidence { get; set; }
    public Dictionary<string, object> Properties { get; set; } = new();
}