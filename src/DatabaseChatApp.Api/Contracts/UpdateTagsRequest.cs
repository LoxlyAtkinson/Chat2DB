namespace DatabaseChatApp.Api.Contracts;

public sealed class UpdateTagsRequest
{
    public IReadOnlyList<string> Tags { get; init; } = Array.Empty<string>();
}