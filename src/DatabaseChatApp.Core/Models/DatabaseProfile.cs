using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing database-level semantic analysis including all tables, relationships, and business domain insights.
/// </summary>
public sealed record DatabaseProfile(
    string DatabaseContext,
    List<TableProfile> TableProfiles,
    List<DataRelationship> DetectedRelationships,
    string BusinessDomain,
    double OverallQualityScore,
    List<string> RecommendedOptimizations,
    SchemaComplexity SchemaComplexity,
    DateTimeOffset AnalyzedAt,
    long TotalRows,
    long EstimatedSize
);

/// <summary>
/// Enumeration representing database schema complexity levels.
/// </summary>
public enum SchemaComplexity
{
    Simple,
    Moderate,
    Complex
}