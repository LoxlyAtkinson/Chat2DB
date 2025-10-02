namespace DatabaseChatApp.Api.Contracts;

public sealed class UpdateDescriptionRequest
{
    public string Description { get; init; } = string.Empty;
}