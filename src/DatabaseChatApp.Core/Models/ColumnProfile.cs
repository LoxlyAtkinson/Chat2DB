using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing column-level semantic analysis results including data patterns, quality metrics, and business context.
/// </summary>
public sealed record ColumnProfile(
    string ColumnName,
    string DataType,
    bool IsPII,
    long UniqueValueCount,
    double NullPercentage,
    List<string> CommonPatterns,
    List<string> SampleValues,
    string BusinessMeaning,
    double QualityScore,
    double Confidence,
    DateTimeOffset AnalyzedAt,
    Dictionary<string, object> Statistics
);