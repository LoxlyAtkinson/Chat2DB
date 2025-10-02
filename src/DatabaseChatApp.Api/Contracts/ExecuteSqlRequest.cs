namespace DatabaseChatApp.Api.Contracts;

public sealed class ExecuteSqlRequest
{
    public string Query { get; init; } = string.Empty;

    public string? ConnectionString { get; init; }

    public string? Provider { get; init; }
}