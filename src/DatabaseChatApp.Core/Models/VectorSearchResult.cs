using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing the result of a vector similarity search including score, metadata, and optional embedding data.
/// </summary>
public sealed record VectorSearchResult(
    string Id,
    float Score,
    Dictionary<string, object> Metadata,
    float[]? Embedding = null,
    float Distance = 0f,
    int Rank = 0
);

/// <summary>
/// Model representing statistics and metadata about a vector collection.
/// </summary>
public sealed record VectorCollectionStats(
    string Name,
    int Count,
    int Dimensions,
    long SizeBytes,
    System.DateTimeOffset CreatedAt,
    System.DateTimeOffset UpdatedAt,
    Dictionary<string, object> Metadata
);