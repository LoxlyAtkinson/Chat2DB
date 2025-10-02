using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing table-level semantic analysis including column profiles, relationships, and business context.
/// </summary>
public sealed record TableProfile(
    string TableName,
    long RowCount,
    List<ColumnProfile> ColumnProfiles,
    List<string> PrimaryKeyColumns,
    List<ForeignKeyRelationship> ForeignKeyRelationships,
    string BusinessPurpose,
    DateTimeOffset DataFreshness,
    double QualityScore,
    List<string> IndexRecommendations,
    DateTimeOffset AnalyzedAt
);