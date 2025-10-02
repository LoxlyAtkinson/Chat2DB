namespace DatabaseChatApp.Core.Configuration;

/// <summary>
/// Configuration options for Neo4j graph database integration.
/// </summary>
public class Neo4jOptions
{
    public const string SectionName = "Neo4j";

    /// <summary>
    /// Neo4j database URI (e.g., bolt://localhost:7687)
    /// </summary>
    public string Uri { get; set; } = "bolt://localhost:7687";

    /// <summary>
    /// Username for Neo4j authentication
    /// </summary>
    public string Username { get; set; } = "neo4j";

    /// <summary>
    /// Password for Neo4j authentication
    /// </summary>
    public string Password { get; set; } = "password";

    /// <summary>
    /// Database name (for Neo4j 4.0+)
    /// </summary>
    public string Database { get; set; } = "neo4j";

    /// <summary>
    /// Connection timeout in seconds
    /// </summary>
    public int ConnectionTimeoutSeconds { get; set; } = 30;

    /// <summary>
    /// Maximum connection pool size
    /// </summary>
    public int MaxConnectionPoolSize { get; set; } = 100;

    /// <summary>
    /// Connection acquisition timeout in seconds
    /// </summary>
    public int ConnectionAcquisitionTimeoutSeconds { get; set; } = 60;

    /// <summary>
    /// Whether to use encrypted connections
    /// </summary>
    public bool Encrypted { get; set; } = false;

    /// <summary>
    /// Trust strategy for TLS connections
    /// </summary>
    public string TrustStrategy { get; set; } = "TrustAllCertificates";

    /// <summary>
    /// Maximum transaction retry time in seconds
    /// </summary>
    public int MaxTransactionRetryTimeSeconds { get; set; } = 30;

    /// <summary>
    /// Whether to enable metrics collection
    /// </summary>
    public bool EnableMetrics { get; set; } = true;

    /// <summary>
    /// Logging level for Neo4j driver
    /// </summary>
    public string LogLevel { get; set; } = "Information";
}