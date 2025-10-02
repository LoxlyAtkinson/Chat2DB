using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing detected data relationships between tables and columns with confidence metrics.
/// </summary>
public sealed record DataRelationship(
    Guid Id,
    string SourceTable,
    string SourceColumn,
    string TargetTable,
    string TargetColumn,
    RelationshipType RelationshipType,
    double Confidence,
    List<string> Evidence,
    string BusinessDescription,
    DateTimeOffset DetectedAt,
    bool IsConfirmed,
    double Strength
);

/// <summary>
/// Enumeration representing different types of data relationships.
/// </summary>
public enum RelationshipType
{
    ForeignKey,
    Semantic,
    Hierarchical,
    Temporal
}