using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Api.Controllers;

/// <summary>
/// API controller for database semantic analysis and profiling operations.
/// Provides endpoints for analyzing database schemas, detecting data patterns, and generating insights.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class AnalysisController : ControllerBase
{
    private readonly ISemanticProfiler _semanticProfiler;
    private readonly IEmbeddingService _embeddingService;
    private readonly IVectorStore _vectorStore;
    private readonly ILogger<AnalysisController> _logger;

    public AnalysisController(
        ISemanticProfiler semanticProfiler,
        IEmbeddingService embeddingService,
        IVectorStore vectorStore,
        ILogger<AnalysisController> logger)
    {
        _semanticProfiler = semanticProfiler ?? throw new ArgumentNullException(nameof(semanticProfiler));
        _embeddingService = embeddingService ?? throw new ArgumentNullException(nameof(embeddingService));
        _vectorStore = vectorStore ?? throw new ArgumentNullException(nameof(vectorStore));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <summary>
    /// Analyzes a specific column in a database table for data patterns, PII detection, and quality metrics.
    /// </summary>
    /// <param name="request">Column analysis request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Detailed column profile with semantic insights</returns>
    [HttpPost("columns/analyze")]
    [ProducesResponseType(typeof(ColumnProfile), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ColumnProfile>> AnalyzeColumnAsync(
        [FromBody] AnalyzeColumnRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting column analysis for {Database}.{Table}.{Column}", 
                AnalysisControllerExtensions.ComputeConnectionHash(request.ConnectionString), request.TableName, request.ColumnName);

            if (string.IsNullOrWhiteSpace(request.ConnectionString) ||
                string.IsNullOrWhiteSpace(request.TableName) ||
                string.IsNullOrWhiteSpace(request.ColumnName))
            {
                return BadRequest("Connection string, table name, and column name are required");
            }

            var profile = await _semanticProfiler.ProfileColumnAsync(
                request.ConnectionString,
                request.DatabaseType,
                request.TableName,
                request.ColumnName,
                cancellationToken);

            _logger.LogInformation("Column analysis completed for {Table}.{Column}", request.TableName, request.ColumnName);
            return Ok(profile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing column {Table}.{Column}", request.TableName, request.ColumnName);
            return StatusCode(500, "An error occurred while analyzing the column");
        }
    }

    /// <summary>
    /// Analyzes an entire database table including all columns, relationships, and optimization recommendations.
    /// </summary>
    /// <param name="request">Table analysis request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Comprehensive table profile with column details and recommendations</returns>
    [HttpPost("tables/analyze")]
    [ProducesResponseType(typeof(TableProfile), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<TableProfile>> AnalyzeTableAsync(
        [FromBody] AnalyzeTableRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting table analysis for {Database}.{Table}", 
                AnalysisControllerExtensions.ComputeConnectionHash(request.ConnectionString), request.TableName);

            if (string.IsNullOrWhiteSpace(request.ConnectionString) ||
                string.IsNullOrWhiteSpace(request.TableName))
            {
                return BadRequest("Connection string and table name are required");
            }

            var profile = await _semanticProfiler.ProfileTableAsync(
                request.ConnectionString,
                request.DatabaseType,
                request.TableName,
                cancellationToken);

            _logger.LogInformation("Table analysis completed for {Table}", request.TableName);
            return Ok(profile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing table {Table}", request.TableName);
            return StatusCode(500, "An error occurred while analyzing the table");
        }
    }

    /// <summary>
    /// Performs comprehensive analysis of an entire database including schema complexity, relationships, and business domain inference.
    /// </summary>
    /// <param name="request">Database analysis request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Complete database profile with optimization recommendations</returns>
    [HttpPost("databases/analyze")]
    [ProducesResponseType(typeof(DatabaseProfile), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<DatabaseProfile>> AnalyzeDatabaseAsync(
        [FromBody] AnalyzeDatabaseRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting database analysis for {Database}", 
                AnalysisControllerExtensions.ComputeConnectionHash(request.ConnectionString));

            if (string.IsNullOrWhiteSpace(request.ConnectionString))
            {
                return BadRequest("Connection string is required");
            }

            var profile = await _semanticProfiler.ProfileDatabaseAsync(
                request.ConnectionString,
                request.DatabaseType,
                cancellationToken);

            _logger.LogInformation("Database analysis completed");
            return Ok(profile);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing database");
            return StatusCode(500, "An error occurred while analyzing the database");
        }
    }

    /// <summary>
    /// Detects relationships between database tables using both explicit foreign keys and semantic pattern analysis.
    /// </summary>
    /// <param name="request">Relationship detection request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of detected relationships with confidence scores</returns>
    [HttpPost("relationships/detect")]
    [ProducesResponseType(typeof(DataRelationship[]), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<DataRelationship[]>> DetectRelationshipsAsync(
        [FromBody] DetectRelationshipsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting relationship detection for database schema");

            if (request.Schema?.Tables == null || !request.Schema.Tables.Any())
            {
                return BadRequest("Database schema with tables is required");
            }

            var relationships = await _semanticProfiler.DetectRelationshipsAsync(
                request.Schema,
                request.ConnectionString,
                request.DatabaseType,
                cancellationToken);

            _logger.LogInformation("Relationship detection completed, found {Count} relationships", relationships.Count);
            return Ok(relationships.ToArray());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error detecting relationships");
            return StatusCode(500, "An error occurred while detecting relationships");
        }
    }

    /// <summary>
    /// Generates and stores semantic embeddings for database schema elements to enable similarity search.
    /// </summary>
    /// <param name="request">Schema embedding request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Summary of embeddings generated and stored</returns>
    [HttpPost("embeddings/generate")]
    [ProducesResponseType(typeof(EmbeddingGenerationResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<EmbeddingGenerationResult>> GenerateSchemaEmbeddingsAsync(
        [FromBody] GenerateEmbeddingsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting embedding generation for schema elements");

            if (request.SchemaElements == null || !request.SchemaElements.Any())
            {
                return BadRequest("Schema elements are required");
            }

            var generatedCount = 0;
            var errors = new List<string>();

            foreach (var element in request.SchemaElements)
            {
                try
                {
                    var embedding = await _embeddingService.GenerateEmbeddingAsync(element.Description, cancellationToken);
                    
                    var metadata = new Dictionary<string, object>
                    {
                        ["type"] = element.Type,
                        ["name"] = element.Name,
                        ["schema"] = element.Schema ?? "",
                        ["description"] = element.Description,
                        ["created_at"] = DateTimeOffset.UtcNow.ToString("O")
                    };

                    await _vectorStore.StoreEmbeddingAsync(element.Id, embedding, metadata, cancellationToken);
                    generatedCount++;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to generate embedding for schema element {ElementId}", element.Id);
                    errors.Add($"Failed to process element {element.Id}: {ex.Message}");
                }
            }

            var result = new EmbeddingGenerationResult
            {
                TotalRequested = request.SchemaElements.Count,
                SuccessfullyGenerated = generatedCount,
                Errors = errors,
                GeneratedAt = DateTimeOffset.UtcNow
            };

            _logger.LogInformation("Embedding generation completed: {Success}/{Total} successful", 
                generatedCount, request.SchemaElements.Count);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating schema embeddings");
            return StatusCode(500, "An error occurred while generating embeddings");
        }
    }

    /// <summary>
    /// Searches for database schema elements similar to a query using semantic embeddings.
    /// </summary>
    /// <param name="request">Semantic search request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>List of similar schema elements ranked by relevance</returns>
    [HttpPost("search/semantic")]
    [ProducesResponseType(typeof(VectorSearchResult[]), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<VectorSearchResult[]>> SemanticSearchAsync(
        [FromBody] SemanticSearchRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            _logger.LogInformation("Starting semantic search for query: {Query}", request.Query);

            if (string.IsNullOrWhiteSpace(request.Query))
            {
                return BadRequest("Search query is required");
            }

            var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(request.Query, cancellationToken);
            
            var filters = new Dictionary<string, object>();
            if (!string.IsNullOrWhiteSpace(request.ElementType))
            {
                filters["type"] = request.ElementType;
            }

            var results = await _vectorStore.SearchSimilarAsync(
                queryEmbedding, 
                request.TopK, 
                filters.Any() ? filters : null, 
                cancellationToken);

            _logger.LogInformation("Semantic search completed, found {Count} results", results.Count);
            return Ok(results.ToArray());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error performing semantic search");
            return StatusCode(500, "An error occurred while performing semantic search");
        }
    }
}

// Request/Response models
public class AnalyzeColumnRequest
{
    public string ConnectionString { get; set; } = "";
    public DatabaseType DatabaseType { get; set; } = DatabaseType.SqlServer;
    public string TableName { get; set; } = "";
    public string ColumnName { get; set; } = "";
}

public class AnalyzeTableRequest
{
    public string ConnectionString { get; set; } = "";
    public DatabaseType DatabaseType { get; set; } = DatabaseType.SqlServer;
    public string TableName { get; set; } = "";
}

public class AnalyzeDatabaseRequest
{
    public string ConnectionString { get; set; } = "";
    public DatabaseType DatabaseType { get; set; } = DatabaseType.SqlServer;
}

public class DetectRelationshipsRequest
{
    public DatabaseSchema Schema { get; set; } = new();
    public string ConnectionString { get; set; } = "";
    public DatabaseType DatabaseType { get; set; } = DatabaseType.SqlServer;
}

public class GenerateEmbeddingsRequest
{
    public List<SchemaElement> SchemaElements { get; set; } = new();
}

public class SchemaElement
{
    public string Id { get; set; } = "";
    public string Type { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Schema { get; set; }
    public string Description { get; set; } = "";
}

public class EmbeddingGenerationResult
{
    public int TotalRequested { get; set; }
    public int SuccessfullyGenerated { get; set; }
    public List<string> Errors { get; set; } = new();
    public DateTimeOffset GeneratedAt { get; set; }
}

public class SemanticSearchRequest
{
    public string Query { get; set; } = "";
    public string? ElementType { get; set; }
    public int TopK { get; set; } = 10;
}

// Helper extension for stable connection string hashing
internal static class AnalysisControllerExtensions
{
    public static string ComputeConnectionHash(string? connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            return "null";
            
        using var sha256 = SHA256.Create();
        var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(connectionString));
        return Convert.ToHexString(hashBytes)[..8]; // First 8 characters for logging
    }
}