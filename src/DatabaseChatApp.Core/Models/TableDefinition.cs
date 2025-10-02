using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

public sealed record TableDefinition(string Name, IReadOnlyList<ColumnDefinition> Columns);
