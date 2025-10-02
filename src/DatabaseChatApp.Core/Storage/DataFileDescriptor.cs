using System;

namespace DatabaseChatApp.Core.Storage;

public sealed record DataFileDescriptor(
    Guid Id,
    string Name,
    string FullPath,
    string Extension,
    long SizeBytes,
    DateTimeOffset LastModified,
    string FileType,
    IReadOnlyList<string>? Tags = null,
    string? MimeType = null,
    long? RowCount = null,
    string HealthStatus = "Unknown",
    string? ValidationMessage = null,
    string? Description = null,
    DateTimeOffset? LastValidated = null
);
