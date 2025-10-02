using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

public sealed record FileMetadata(
    string? MimeType,
    long? RowCount,
    int? ColumnCount,
    long? EstimatedSize,
    string? Encoding,
    bool? HasHeaders,
    IReadOnlyDictionary<string, object>? AdditionalProperties = null
);
