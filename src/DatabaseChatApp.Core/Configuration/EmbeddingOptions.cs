namespace DatabaseChatApp.Core.Configuration;

/// <summary>
/// Configuration options for the embedding service supporting multiple AI providers.
/// </summary>
public class EmbeddingOptions
{
    public const string SectionName = "Embedding";

    /// <summary>
    /// The embedding provider to use (OpenAI, Ollama, etc.)
    /// </summary>
    public string Provider { get; set; } = "Ollama";

    /// <summary>
    /// API endpoint URL for the embedding service
    /// </summary>
    public string Endpoint { get; set; } = "http://localhost:11434/api/embeddings";

    /// <summary>
    /// API key for authentication (required for OpenAI)
    /// </summary>
    public string ApiKey { get; set; } = "";

    /// <summary>
    /// Name of the embedding model to use
    /// </summary>
    public string ModelName { get; set; } = "nomic-embed-text";

    /// <summary>
    /// Request timeout in seconds
    /// </summary>
    public int TimeoutSeconds { get; set; } = 60;

    /// <summary>
    /// Maximum number of retry attempts for failed requests
    /// </summary>
    public int MaxRetries { get; set; } = 3;

    /// <summary>
    /// Number of texts to process in a single batch
    /// </summary>
    public int BatchSize { get; set; } = 10;

    /// <summary>
    /// Delay between batches in milliseconds (for rate limiting)
    /// </summary>
    public int DelayBetweenBatchesMs { get; set; } = 1000;

    /// <summary>
    /// Delay between individual requests in milliseconds
    /// </summary>
    public int DelayBetweenRequestsMs { get; set; } = 100;

    /// <summary>
    /// Whether the provider supports batch requests (e.g., OpenAI does)
    /// </summary>
    public bool SupportsBatchRequests { get; set; } = false;

    /// <summary>
    /// Expected dimensions of the embedding vectors
    /// </summary>
    public int EmbeddingDimensions { get; set; } = 768;
}