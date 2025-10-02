using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing a node in the knowledge graph with labels, properties, and metadata.
/// </summary>
public sealed record GraphNode(
    string Id,
    List<string> Labels,
    Dictionary<string, object> Properties,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    string? Source = null,
    double? Confidence = null
);

/// <summary>
/// Model representing a relationship between two nodes in the knowledge graph.
/// </summary>
public sealed record GraphRelationship(
    string Id,
    string SourceNodeId,
    string TargetNodeId,
    string RelationshipType,
    Dictionary<string, object> Properties,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    double? Strength = null,
    string? Source = null
);

/// <summary>
/// Model representing a path between nodes in the knowledge graph.
/// </summary>
public sealed record GraphPath(
    List<GraphNode> Nodes,
    List<GraphRelationship> Relationships,
    double TotalWeight,
    int Length,
    string PathType
);

/// <summary>
/// Model representing the neighborhood around a specific node in the knowledge graph.
/// </summary>
public sealed record GraphNeighborhood(
    GraphNode CentralNode,
    List<GraphNode> NeighborNodes,
    List<GraphRelationship> Relationships,
    int Depth,
    Dictionary<string, int> RelationshipTypeCounts
);

/// <summary>
/// Model containing comprehensive statistics about the knowledge graph.
/// </summary>
public sealed record GraphStatistics(
    int TotalNodes,
    int TotalRelationships,
    Dictionary<string, int> NodeLabelCounts,
    Dictionary<string, int> RelationshipTypeCounts,
    double AverageNodeDegree,
    int MaxNodeDegree,
    int ConnectedComponents,
    double ClusteringCoefficient,
    DateTimeOffset GeneratedAt,
    Dictionary<string, object> AdditionalMetrics
);