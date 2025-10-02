namespace DatabaseChatApp.Core.Models;

public sealed record ColumnDefinition(string Name, string DataType, bool IsNullable);
