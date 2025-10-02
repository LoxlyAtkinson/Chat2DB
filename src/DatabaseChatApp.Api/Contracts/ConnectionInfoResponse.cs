namespace DatabaseChatApp.Api.Contracts;

public sealed class ConnectionInfoResponse
{
    public string Provider { get; init; } = string.Empty;

    public string Database { get; init; } = string.Empty;

    public string ConnectionString { get; init; } = string.Empty;
}
