namespace DatabaseChatApp.Core.Configuration;

public sealed class OllamaOptions
{
    public const string DefaultModel = "llama3.1:8b";

    public const string SectionName = "Ollama";

    public string BaseUrl { get; set; } = "http://localhost:11434";

    public string Model { get; set; } = DefaultModel;
    
    /// <summary>
    /// HTTP timeout for Ollama API requests in seconds. Default is 180 seconds (3 minutes).
    /// </summary>
    public int TimeoutSeconds { get; set; } = 180;
}
