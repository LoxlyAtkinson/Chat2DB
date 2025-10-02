using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DatabaseChatApp.Infrastructure.Services.Vector;

public class ChromaVectorStore : IVectorStore, IDisposable
{
    private readonly HttpClient _httpClient;
    private readonly ChromaOptions _options;
    private readonly ILogger<ChromaVectorStore> _logger;
    private readonly JsonSerializerOptions _jsonOptions;
    private readonly SemaphoreSlim _initializationLock = new(1, 1);
    private bool _collectionInitialized = false;

    public ChromaVectorStore(HttpClient httpClient, IOptions<ChromaOptions> options, ILogger<ChromaVectorStore> logger)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
        _options = options?.Value ?? throw new ArgumentNullException(nameof(options));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));

        _httpClient.BaseAddress = new Uri(_options.BaseUrl);
        _httpClient.Timeout = TimeSpan.FromSeconds(_options.TimeoutSeconds);

        if (!string.IsNullOrEmpty(_options.ApiKey))
        {
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_options.ApiKey}");
        }

        _jsonOptions = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            WriteIndented = false
        };
    }

    public async Task StoreEmbeddingAsync(string id, float[] embedding, Dictionary<string, object> metadata, CancellationToken cancellationToken)
    {
        try
        {
            await EnsureCollectionExistsAsync(cancellationToken);
            
            // Validate metadata before storing
            ValidateMetadata(metadata);
            
            _logger.LogDebug("Storing embedding for ID: {Id}", id);

            var request = new
            {
                ids = new[] { id },
                embeddings = new[] { embedding },
                metadatas = new[] { metadata }
            };

            var response = await ExecuteWithRetryAsync(async () =>
            {
                var json = JsonSerializer.Serialize(request, _jsonOptions);
                var content = new StringContent(json, Encoding.UTF8, "application/json");
                
                return await _httpClient.PostAsync($"/api/v1/collections/{_options.CollectionName}/add", content, cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to store embedding: {response.StatusCode} - {errorContent}");
            }

            _logger.LogDebug("Successfully stored embedding for ID: {Id}", id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error storing embedding for ID: {Id}", id);
            throw;
        }
    }

    public async Task<List<VectorSearchResult>> SearchSimilarAsync(float[] queryEmbedding, int topK, Dictionary<string, object>? filters, CancellationToken cancellationToken)
    {
        try
        {
            await EnsureCollectionExistsAsync(cancellationToken);
            _logger.LogDebug("Searching for similar vectors, topK: {TopK}", topK);

            var request = new
            {
                query_embeddings = new[] { queryEmbedding },
                n_results = topK,
                where = filters,
                include = new[] { "metadatas", "distances" }
            };

            var response = await ExecuteWithRetryAsync(async () =>
            {
                var json = JsonSerializer.Serialize(request, _jsonOptions);
                var content = new StringContent(json, Encoding.UTF8, "application/json");
                
                return await _httpClient.PostAsync($"/api/v1/collections/{_options.CollectionName}/query", content, cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to search vectors: {response.StatusCode} - {errorContent}");
            }

            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            var searchResponse = JsonSerializer.Deserialize<ChromaSearchResponse>(responseContent, _jsonOptions);

            var results = new List<VectorSearchResult>();
            if (searchResponse?.ids?.Length > 0 && searchResponse.ids[0] != null)
            {
                for (int i = 0; i < searchResponse.ids[0].Length; i++)
                {
                    var rawMetadata = searchResponse.metadatas?[0]?[i] ?? new Dictionary<string, JsonElement>();
                    var metadata = ConvertJsonElementDictionary(rawMetadata);
                    var distance = searchResponse.distances?[0]?[i] ?? 1.0f;
                    var score = 1.0f - distance; // Convert distance to similarity score

                    results.Add(new VectorSearchResult(
                        Id: searchResponse.ids[0][i],
                        Score: score,
                        Metadata: metadata,
                        Distance: distance,
                        Rank: i + 1
                    ));
                }
            }

            _logger.LogDebug("Found {Count} similar vectors", results.Count);
            return results;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error searching for similar vectors");
            throw;
        }
    }

    public async Task DeleteEmbeddingAsync(string id, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogDebug("Deleting embedding for ID: {Id}", id);

            var request = new
            {
                ids = new[] { id }
            };

            var response = await ExecuteWithRetryAsync(async () =>
            {
                var json = JsonSerializer.Serialize(request, _jsonOptions);
                var content = new StringContent(json, Encoding.UTF8, "application/json");
                
                return await _httpClient.PostAsync($"/api/v1/collections/{_options.CollectionName}/delete", content, cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to delete embedding: {response.StatusCode} - {errorContent}");
            }

            _logger.LogDebug("Successfully deleted embedding for ID: {Id}", id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting embedding for ID: {Id}", id);
            throw;
        }
    }

    public async Task UpdateMetadataAsync(string id, Dictionary<string, object> metadata, CancellationToken cancellationToken)
    {
        try
        {
            // Validate metadata before updating
            ValidateMetadata(metadata);
            
            _logger.LogDebug("Updating metadata for ID: {Id}", id);

            var request = new
            {
                ids = new[] { id },
                metadatas = new[] { metadata }
            };

            var response = await ExecuteWithRetryAsync(async () =>
            {
                var json = JsonSerializer.Serialize(request, _jsonOptions);
                var content = new StringContent(json, Encoding.UTF8, "application/json");
                
                return await _httpClient.PostAsync($"/api/v1/collections/{_options.CollectionName}/update", content, cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to update metadata: {response.StatusCode} - {errorContent}");
            }

            _logger.LogDebug("Successfully updated metadata for ID: {Id}", id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating metadata for ID: {Id}", id);
            throw;
        }
    }

    public async Task<VectorCollectionStats> GetCollectionStatsAsync(CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogDebug("Getting collection statistics");

            var response = await ExecuteWithRetryAsync(async () =>
            {
                return await _httpClient.GetAsync($"/api/v1/collections/{_options.CollectionName}", cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to get collection stats: {response.StatusCode} - {errorContent}");
            }

            var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
            var collectionInfo = JsonSerializer.Deserialize<ChromaCollectionInfo>(responseContent, _jsonOptions);

            var stats = new VectorCollectionStats(
                Name: _options.CollectionName,
                Count: collectionInfo?.count ?? 0,
                Dimensions: collectionInfo?.metadata?.TryGetValue("dimension", out var dim) == true ? Convert.ToInt32(dim) : 0,
                SizeBytes: 0, // ChromaDB doesn't provide size info directly
                CreatedAt: DateTimeOffset.UtcNow.AddDays(-1), // Placeholder
                UpdatedAt: DateTimeOffset.UtcNow,
                Metadata: collectionInfo?.metadata ?? new Dictionary<string, object>()
            );

            _logger.LogDebug("Collection stats retrieved: {Count} vectors", stats.Count);
            return stats;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting collection statistics");
            throw;
        }
    }

    public async Task CreateCollectionAsync(string name, int dimensions, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation("Creating collection: {Name} with {Dimensions} dimensions", name, dimensions);

            var request = new
            {
                name = name,
                metadata = new Dictionary<string, object> { { "dimension", dimensions } },
                get_or_create = true
            };

            var response = await ExecuteWithRetryAsync(async () =>
            {
                var json = JsonSerializer.Serialize(request, _jsonOptions);
                var content = new StringContent(json, Encoding.UTF8, "application/json");
                
                return await _httpClient.PostAsync("/api/v1/collections", content, cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to create collection: {response.StatusCode} - {errorContent}");
            }

            _logger.LogInformation("Successfully created collection: {Name}", name);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating collection: {Name}", name);
            throw;
        }
    }

    public async Task DeleteCollectionAsync(string name, CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation("Deleting collection: {Name}", name);

            var response = await ExecuteWithRetryAsync(async () =>
            {
                return await _httpClient.DeleteAsync($"/api/v1/collections/{name}", cancellationToken);
            }, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new InvalidOperationException($"Failed to delete collection: {response.StatusCode} - {errorContent}");
            }

            _logger.LogInformation("Successfully deleted collection: {Name}", name);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting collection: {Name}", name);
            throw;
        }
    }

    private async Task EnsureCollectionExistsAsync(CancellationToken cancellationToken)
    {
        if (_collectionInitialized || !_options.AutoCreateCollection)
            return;

        await _initializationLock.WaitAsync(cancellationToken);
        try
        {
            if (_collectionInitialized)
                return;

            _logger.LogDebug("Checking if collection {CollectionName} exists", _options.CollectionName);

            // Check if collection exists
            var response = await ExecuteWithRetryAsync(async () =>
            {
                return await _httpClient.GetAsync($"/api/v1/collections/{_options.CollectionName}", cancellationToken);
            }, cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogDebug("Collection {CollectionName} already exists", _options.CollectionName);
                _collectionInitialized = true;
                return;
            }

            if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
            {
                _logger.LogInformation("Creating collection {CollectionName}", _options.CollectionName);
                await CreateCollectionAsync(_options.CollectionName, _options.DefaultDimensions, cancellationToken);
                _collectionInitialized = true;
            }
            else
            {
                var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning("Failed to check collection existence: {StatusCode} - {Error}", response.StatusCode, errorContent);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error ensuring collection {CollectionName} exists", _options.CollectionName);
            // Don't throw - allow operations to continue and fail gracefully if needed
        }
        finally
        {
            _initializationLock.Release();
        }
    }

    public async Task<bool> HealthCheckAsync(CancellationToken cancellationToken)
    {
        try
        {
            var response = await ExecuteWithRetryAsync(async () =>
            {
                return await _httpClient.GetAsync("/api/v1/heartbeat", cancellationToken);
            }, cancellationToken);

            return response.IsSuccessStatusCode;
        }
        catch
        {
            return false;
        }
    }

    private async Task<HttpResponseMessage> ExecuteWithRetryAsync(Func<Task<HttpResponseMessage>> operation, CancellationToken cancellationToken)
    {
        var attempts = 0;
        while (attempts < _options.MaxRetries)
        {
            try
            {
                var response = await operation();
                if (response.IsSuccessStatusCode || attempts >= _options.MaxRetries - 1)
                {
                    return response;
                }

                _logger.LogWarning("Request failed with status {StatusCode}, attempt {Attempt}/{MaxRetries}", 
                    response.StatusCode, attempts + 1, _options.MaxRetries);
            }
            catch (HttpRequestException ex) when (attempts < _options.MaxRetries - 1)
            {
                _logger.LogWarning(ex, "HTTP request failed, attempt {Attempt}/{MaxRetries}", attempts + 1, _options.MaxRetries);
            }
            catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested && attempts < _options.MaxRetries - 1)
            {
                _logger.LogWarning(ex, "Request timed out, attempt {Attempt}/{MaxRetries}", attempts + 1, _options.MaxRetries);
            }

            attempts++;
            if (attempts < _options.MaxRetries)
            {
                var delay = TimeSpan.FromMilliseconds(Math.Pow(2, attempts) * 1000);
                await Task.Delay(delay, cancellationToken);
            }
        }

        throw new InvalidOperationException($"Failed to execute operation after {_options.MaxRetries} attempts");
    }

    private class ChromaSearchResponse
    {
        public string[][]? ids { get; set; }
        public Dictionary<string, JsonElement>[][]? metadatas { get; set; }
        public float[][]? distances { get; set; }
    }

    private class ChromaCollectionInfo
    {
        public string? name { get; set; }
        public int count { get; set; }
        public Dictionary<string, object>? metadata { get; set; }
    }

    private static Dictionary<string, object> ConvertJsonElementDictionary(Dictionary<string, JsonElement> jsonDict)
    {
        var result = new Dictionary<string, object>();
        foreach (var kvp in jsonDict)
        {
            result[kvp.Key] = ConvertJsonElement(kvp.Value);
        }
        return result;
    }

    private static object ConvertJsonElement(JsonElement element)
    {
        return element.ValueKind switch
        {
            JsonValueKind.String => element.GetString() ?? "",
            JsonValueKind.Number => element.TryGetInt32(out var intVal) ? intVal : element.GetDouble(),
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            JsonValueKind.Null => null!,
            JsonValueKind.Array => element.EnumerateArray().Select(ConvertJsonElement).ToList(),
            JsonValueKind.Object => element.EnumerateObject().ToDictionary(
                prop => prop.Name, 
                prop => ConvertJsonElement(prop.Value)),
            _ => element.ToString()
        };
    }

    private void ValidateMetadata(Dictionary<string, object> metadata)
    {
        if (metadata == null)
        {
            throw new ArgumentNullException(nameof(metadata));
        }

        // Check for maximum metadata size
        var totalSize = EstimateMetadataSize(metadata);
        if (totalSize > _options.MaxMetadataSizeBytes)
        {
            throw new InvalidOperationException($"Metadata size ({totalSize} bytes) exceeds maximum allowed size ({_options.MaxMetadataSizeBytes} bytes)");
        }

        // Check for maximum number of metadata keys
        if (metadata.Count > _options.MaxMetadataKeys)
        {
            throw new InvalidOperationException($"Metadata has {metadata.Count} keys, but maximum allowed is {_options.MaxMetadataKeys}");
        }

        // Validate each metadata key and value
        foreach (var kvp in metadata)
        {
            ValidateMetadataKey(kvp.Key);
            ValidateMetadataValue(kvp.Key, kvp.Value);
        }

        // Validate required metadata fields
        ValidateRequiredMetadata(metadata);
    }

    private void ValidateMetadataKey(string key)
    {
        if (string.IsNullOrWhiteSpace(key))
        {
            throw new ArgumentException("Metadata keys cannot be null, empty, or whitespace");
        }

        if (key.Length > _options.MaxMetadataKeyLength)
        {
            throw new ArgumentException($"Metadata key '{key}' exceeds maximum length of {_options.MaxMetadataKeyLength} characters");
        }

        // Check for reserved key prefixes
        var reservedPrefixes = new[] { "_chroma", "_system", "_internal" };
        if (reservedPrefixes.Any(prefix => key.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)))
        {
            throw new ArgumentException($"Metadata key '{key}' uses a reserved prefix");
        }

        // Validate key format (alphanumeric, underscore, dash)
        if (!IsValidMetadataKeyFormat(key))
        {
            throw new ArgumentException($"Metadata key '{key}' contains invalid characters. Only alphanumeric, underscore, and dash are allowed");
        }
    }

    private void ValidateMetadataValue(string key, object value)
    {
        if (value == null)
        {
            return; // Null values are allowed
        }

        // Check for supported types
        if (!IsSupportedMetadataType(value))
        {
            throw new ArgumentException($"Metadata value for key '{key}' has unsupported type '{value.GetType().Name}'. Supported types: string, int, long, float, double, bool, DateTime");
        }

        // Validate string length
        if (value is string str && str.Length > _options.MaxMetadataValueLength)
        {
            throw new ArgumentException($"Metadata string value for key '{key}' exceeds maximum length of {_options.MaxMetadataValueLength} characters");
        }

        // Validate numeric ranges
        ValidateNumericRange(key, value);
    }

    private void ValidateRequiredMetadata(Dictionary<string, object> metadata)
    {
        var requiredFields = new[] { "type", "created_at" };
        foreach (var field in requiredFields)
        {
            if (!metadata.ContainsKey(field))
            {
                _logger.LogWarning("Metadata missing recommended field: {Field}", field);
            }
        }

        // Validate specific field formats
        if (metadata.TryGetValue("created_at", out var createdAt) && createdAt is string createdAtStr)
        {
            if (!DateTimeOffset.TryParse(createdAtStr, out _))
            {
                throw new ArgumentException("Metadata field 'created_at' must be a valid ISO 8601 date string");
            }
        }

        if (metadata.TryGetValue("type", out var type) && type is string typeStr)
        {
            var allowedTypes = new[] { "query", "schema_knowledge", "document", "relationship", "node" };
            if (!allowedTypes.Contains(typeStr))
            {
                _logger.LogWarning("Metadata field 'type' has unexpected value: {Type}. Allowed values: {AllowedTypes}", 
                    typeStr, string.Join(", ", allowedTypes));
            }
        }
    }

    private static bool IsValidMetadataKeyFormat(string key)
    {
        return key.All(c => char.IsLetterOrDigit(c) || c == '_' || c == '-');
    }

    private static bool IsSupportedMetadataType(object value)
    {
        return value is string || value is int || value is long || value is float || 
               value is double || value is bool || value is DateTime || value is DateTimeOffset;
    }

    private static void ValidateNumericRange(string key, object value)
    {
        switch (value)
        {
            case int intVal when intVal < int.MinValue || intVal > int.MaxValue:
                throw new ArgumentOutOfRangeException($"Metadata integer value for key '{key}' is out of range");
            case long longVal when longVal < long.MinValue || longVal > long.MaxValue:
                throw new ArgumentOutOfRangeException($"Metadata long value for key '{key}' is out of range");
            case float floatVal when float.IsInfinity(floatVal) || float.IsNaN(floatVal):
                throw new ArgumentException($"Metadata float value for key '{key}' cannot be infinity or NaN");
            case double doubleVal when double.IsInfinity(doubleVal) || double.IsNaN(doubleVal):
                throw new ArgumentException($"Metadata double value for key '{key}' cannot be infinity or NaN");
        }
    }

    private static int EstimateMetadataSize(Dictionary<string, object> metadata)
    {
        var size = 0;
        foreach (var kvp in metadata)
        {
            size += Encoding.UTF8.GetByteCount(kvp.Key);
            size += kvp.Value switch
            {
                string str => Encoding.UTF8.GetByteCount(str),
                int => 4,
                long => 8,
                float => 4,
                double => 8,
                bool => 1,
                DateTime => 8,
                DateTimeOffset => 8,
                _ => Encoding.UTF8.GetByteCount(kvp.Value?.ToString() ?? "")
            };
        }
        return size;
    }

    public void Dispose()
    {
        _initializationLock?.Dispose();
    }
}