namespace DatabaseChatApp.Core.Configuration;

public sealed class ChatOptions
{
    public const string SectionName = "Chat";

    public string Provider { get; set; } = "OpenAI";
}
