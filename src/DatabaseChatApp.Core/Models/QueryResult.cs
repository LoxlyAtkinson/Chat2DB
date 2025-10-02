using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

public sealed record QueryResult(IReadOnlyList<string> Columns, IReadOnlyList<IReadOnlyList<object?>> Rows)
{
    public static readonly QueryResult Empty = new(Array.Empty<string>(), Array.Empty<IReadOnlyList<object?>>());
}
