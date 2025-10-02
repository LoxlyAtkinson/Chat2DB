namespace DatabaseChatApp.Api.Contracts;

public sealed class TestConnectionRequest
{
    public string? ConnectionString { get; init; }

    public string? Provider { get; init; }

    // DBISAM-specific properties
    public string? DatabasePath { get; init; }

    public string? DriverName { get; init; }
}