namespace DatabaseChatApp.Core.Configuration;

public sealed class OpenAiOptions
{
    public const string DefaultModel = "gpt-3.5-turbo";

    public const string SectionName = "OpenAI";

    public string ApiKey { get; set; } = string.Empty;

    public string Model { get; set; } = DefaultModel;
}
