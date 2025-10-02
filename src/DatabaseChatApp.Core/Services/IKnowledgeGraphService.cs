using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for knowledge graph operations providing semantic relationship modeling and graph-based query capabilities.
/// Supports Neo4j integration for storing and querying complex data relationships.
/// </summary>
public interface IKnowledgeGraphService
{
    /// <summary>
    /// Creates a new node in the knowledge graph with specified labels and properties.
    /// </summary>
    /// <param name="node">Node information including labels and properties</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Created node with assigned ID</returns>
    Task<GraphNode> CreateNodeAsync(GraphNode node, CancellationToken cancellationToken);

    /// <summary>
    /// Creates a relationship between two nodes in the knowledge graph.
    /// </summary>
    /// <param name="relationship">Relationship information including source, target, and properties</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Created relationship with assigned ID</returns>
    Task<GraphRelationship> CreateRelationshipAsync(GraphRelationship relationship, CancellationToken cancellationToken);

    /// <summary>
    /// Executes a Cypher query against the knowledge graph and returns results.
    /// </summary>
    /// <param name="cypherQuery">Cypher query string</param>
    /// <param name="parameters">Query parameters</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Query results as a list of dictionaries</returns>
    Task<List<Dictionary<string, object>>> ExecuteCypherQueryAsync(string cypherQuery, Dictionary<string, object>? parameters, CancellationToken cancellationToken);

    /// <summary>
    /// Finds nodes matching specified criteria including labels and property filters.
    /// </summary>
    /// <param name="labels">Node labels to match</param>
    /// <param name="properties">Property filters</param>
    /// <param name="limit">Maximum number of results to return</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of matching nodes</returns>
    Task<List<GraphNode>> FindNodesAsync(List<string> labels, Dictionary<string, object>? properties, int limit, CancellationToken cancellationToken);

    /// <summary>
    /// Finds relationships matching specified criteria including type and property filters.
    /// </summary>
    /// <param name="relationshipType">Relationship type to match (null for all types)</param>
    /// <param name="properties">Property filters</param>
    /// <param name="limit">Maximum number of results to return</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of matching relationships</returns>
    Task<List<GraphRelationship>> FindRelationshipsAsync(string? relationshipType, Dictionary<string, object>? properties, int limit, CancellationToken cancellationToken);

    /// <summary>
    /// Discovers paths between two nodes with optional constraints on path length and relationship types.
    /// </summary>
    /// <param name="sourceNodeId">Starting node ID</param>
    /// <param name="targetNodeId">Target node ID</param>
    /// <param name="maxDepth">Maximum path length to explore</param>
    /// <param name="relationshipTypes">Allowed relationship types (null for all types)</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of paths between the nodes</returns>
    Task<List<GraphPath>> FindPathsAsync(string sourceNodeId, string targetNodeId, int maxDepth, List<string>? relationshipTypes, CancellationToken cancellationToken);

    /// <summary>
    /// Gets detailed information about neighboring nodes connected to a specified node.
    /// </summary>
    /// <param name="nodeId">Central node ID</param>
    /// <param name="depth">Depth of neighborhood to explore</param>
    /// <param name="relationshipTypes">Types of relationships to follow</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Neighborhood graph structure</returns>
    Task<GraphNeighborhood> GetNeighborhoodAsync(string nodeId, int depth, List<string>? relationshipTypes, CancellationToken cancellationToken);

    /// <summary>
    /// Updates properties of an existing node in the knowledge graph.
    /// </summary>
    /// <param name="nodeId">Node ID to update</param>
    /// <param name="properties">Properties to update or add</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Updated node information</returns>
    Task<GraphNode> UpdateNodeAsync(string nodeId, Dictionary<string, object> properties, CancellationToken cancellationToken);

    /// <summary>
    /// Updates properties of an existing relationship in the knowledge graph.
    /// </summary>
    /// <param name="relationshipId">Relationship ID to update</param>
    /// <param name="properties">Properties to update or add</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Updated relationship information</returns>
    Task<GraphRelationship> UpdateRelationshipAsync(string relationshipId, Dictionary<string, object> properties, CancellationToken cancellationToken);

    /// <summary>
    /// Deletes a node and all its relationships from the knowledge graph.
    /// </summary>
    /// <param name="nodeId">Node ID to delete</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task DeleteNodeAsync(string nodeId, CancellationToken cancellationToken);

    /// <summary>
    /// Deletes a relationship from the knowledge graph.
    /// </summary>
    /// <param name="relationshipId">Relationship ID to delete</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task DeleteRelationshipAsync(string relationshipId, CancellationToken cancellationToken);

    /// <summary>
    /// Retrieves comprehensive statistics about the knowledge graph including node counts, relationship types, and performance metrics.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Graph statistics and metrics</returns>
    Task<GraphStatistics> GetGraphStatisticsAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Gets graph visualization data for a specific database context.
    /// </summary>
    /// <param name="databaseContext">Database context to visualize</param>
    /// <param name="maxNodes">Maximum number of nodes to return</param>
    /// <param name="relationshipTypes">Relationship types to include</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Graph visualization data</returns>
    Task<object> GetGraphVisualizationAsync(string databaseContext, int maxNodes, string[]? relationshipTypes, CancellationToken cancellationToken);

    /// <summary>
    /// Gets the neighborhood of a specific node.
    /// </summary>
    /// <param name="nodeId">Node ID to explore</param>
    /// <param name="depth">Depth of exploration</param>
    /// <param name="relationshipTypes">Relationship types to follow</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Node neighborhood data</returns>
    Task<object> GetNodeNeighborhoodAsync(string nodeId, int depth, string[]? relationshipTypes, CancellationToken cancellationToken);

    /// <summary>
    /// Confirms a discovered relationship with a confidence score.
    /// </summary>
    /// <param name="relationshipId">Relationship ID to confirm</param>
    /// <param name="confidenceScore">Confidence score (0.0 to 1.0)</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task ConfirmRelationshipAsync(string relationshipId, double confidenceScore, CancellationToken cancellationToken);
}