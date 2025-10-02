namespace DatabaseChatApp.Api.Contracts;

public sealed class ValidateFilesBatchRequest
{
    public IReadOnlyList<Guid> FileIds { get; init; } = Array.Empty<Guid>();
}