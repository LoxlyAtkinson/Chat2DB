using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Storage;

public sealed record DataSourceScanResult(
    Guid Id,
    string RootPath,
    DateTimeOffset CompletedAt,
    IReadOnlyList<DataFileDescriptor> Files);
