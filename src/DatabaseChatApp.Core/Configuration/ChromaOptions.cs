namespace DatabaseChatApp.Core.Configuration;

/// <summary>
/// Configuration options for ChromaDB vector store integration.
/// </summary>
public class ChromaOptions
{
    public const string SectionName = "ChromaDB";

    /// <summary>
    /// Base URL for the ChromaDB server
    /// </summary>
    public string BaseUrl { get; set; } = "http://localhost:8000";

    /// <summary>
    /// API key for authentication (if required)
    /// </summary>
    public string ApiKey { get; set; } = "";

    /// <summary>
    /// Default collection name for storing vectors
    /// </summary>
    public string CollectionName { get; set; } = "chat2db_embeddings";

    /// <summary>
    /// Request timeout in seconds
    /// </summary>
    public int TimeoutSeconds { get; set; } = 30;

    /// <summary>
    /// Maximum number of retry attempts for failed requests
    /// </summary>
    public int MaxRetries { get; set; } = 3;

    /// <summary>
    /// Whether to automatically create collections if they don't exist
    /// </summary>
    public bool AutoCreateCollection { get; set; } = true;

    /// <summary>
    /// Default embedding dimensions for new collections
    /// </summary>
    public int DefaultDimensions { get; set; } = 768;

    /// <summary>
    /// Distance function to use for similarity calculations
    /// </summary>
    public string DistanceFunction { get; set; } = "cosine";

    /// <summary>
    /// Whether to enable persistence for the ChromaDB instance
    /// </summary>
    public bool EnablePersistence { get; set; } = true;

    /// <summary>
    /// Path for ChromaDB persistence (if using file-based storage)
    /// </summary>
    public string PersistencePath { get; set; } = "./chroma_data";

    /// <summary>
    /// Maximum size of metadata in bytes per entry
    /// </summary>
    public int MaxMetadataSizeBytes { get; set; } = 10240; // 10KB

    /// <summary>
    /// Maximum number of metadata keys per entry
    /// </summary>
    public int MaxMetadataKeys { get; set; } = 50;

    /// <summary>
    /// Maximum length of metadata key names
    /// </summary>
    public int MaxMetadataKeyLength { get; set; } = 100;

    /// <summary>
    /// Maximum length of metadata string values
    /// </summary>
    public int MaxMetadataValueLength { get; set; } = 1000;
}