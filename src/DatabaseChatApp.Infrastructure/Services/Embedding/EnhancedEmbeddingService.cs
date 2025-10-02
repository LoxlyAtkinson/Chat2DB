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

namespace DatabaseChatApp.Infrastructure.Services.Embedding;

public class EnhancedEmbeddingService : IEmbeddingService
{
    private readonly HttpClient _httpClient;
    private readonly EmbeddingOptions _options;
    private readonly ILogger<EnhancedEmbeddingService> _logger;
    private readonly JsonSerializerOptions _jsonOptions;

    public EnhancedEmbeddingService(
        HttpClient httpClient, 
        IOptions<EmbeddingOptions> options, 
        ILogger<EnhancedEmbeddingService> logger)
    {
        _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
        _options = options?.Value ?? throw new ArgumentNullException(nameof(options));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));

        _httpClient.Timeout = TimeSpan.FromSeconds(_options.TimeoutSeconds);

        _jsonOptions = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            WriteIndented = false
        };
    }

    public async Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(text))
            throw new ArgumentException("Text cannot be null or empty", nameof(text));

        try
        {
            _logger.LogDebug("Generating embedding for text of length {Length} using provider {Provider}", 
                text.Length, _options.Provider);

            var embedding = _options.Provider.ToLowerInvariant() switch
            {
                "openai" => await GenerateOpenAiEmbeddingAsync(text, cancellationToken),
                "ollama" => await GenerateOllamaEmbeddingAsync(text, cancellationToken),
                _ => throw new NotSupportedException($"Embedding provider '{_options.Provider}' is not supported")
            };

            _logger.LogDebug("Successfully generated embedding with {Dimensions} dimensions", embedding.Length);
            return embedding;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating embedding for text");
            throw;
        }
    }

    public async Task<List<float[]>> GenerateBatchEmbeddingsAsync(List<string> texts, CancellationToken cancellationToken = default)
    {
        if (texts == null || !texts.Any())
            throw new ArgumentException("Texts list cannot be null or empty", nameof(texts));

        try
        {
            _logger.LogInformation("Generating batch embeddings for {Count} texts using provider {Provider}", 
                texts.Count, _options.Provider);

            var embeddings = new List<float[]>();

            // Process in batches to avoid overwhelming the API
            var batchSize = _options.BatchSize;
            for (int i = 0; i < texts.Count; i += batchSize)
            {
                cancellationToken.ThrowIfCancellationRequested();
                
                var batch = texts.Skip(i).Take(batchSize).ToList();
                var batchEmbeddings = await ProcessBatchAsync(batch, cancellationToken);
                embeddings.AddRange(batchEmbeddings);

                // Add delay between batches to respect rate limits
                if (i + batchSize < texts.Count && _options.DelayBetweenBatchesMs > 0)
                {
                    await Task.Delay(_options.DelayBetweenBatchesMs, cancellationToken);
                }
            }

            _logger.LogInformation("Successfully generated {Count} embeddings", embeddings.Count);
            return embeddings;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating batch embeddings");
            throw;
        }
    }

    public async Task<float> CalculateSimilarityAsync(float[] embedding1, float[] embedding2, CancellationToken cancellationToken = default)
    {
        if (embedding1 == null || embedding2 == null)
            throw new ArgumentException("Embeddings cannot be null");

        if (embedding1.Length != embedding2.Length)
            throw new ArgumentException("Embeddings must have the same dimensions");

        try
        {
            // Calculate cosine similarity
            var dotProduct = 0.0f;
            var magnitude1 = 0.0f;
            var magnitude2 = 0.0f;

            for (int i = 0; i < embedding1.Length; i++)
            {
                dotProduct += embedding1[i] * embedding2[i];
                magnitude1 += embedding1[i] * embedding1[i];
                magnitude2 += embedding2[i] * embedding2[i];
            }

            magnitude1 = (float)Math.Sqrt(magnitude1);
            magnitude2 = (float)Math.Sqrt(magnitude2);

            if (magnitude1 == 0.0f || magnitude2 == 0.0f)
                return 0.0f;

            var similarity = dotProduct / (magnitude1 * magnitude2);
            
            _logger.LogDebug("Calculated similarity: {Similarity}", similarity);
            return similarity;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error calculating similarity");
            throw;
        }
    }

    public async Task<List<(string text, float similarity)>> FindSimilarTextsAsync(
        string queryText, 
        List<(string text, float[] embedding)> candidates, 
        int topK, 
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(queryText))
            throw new ArgumentException("Query text cannot be null or empty", nameof(queryText));

        if (candidates == null || !candidates.Any())
            return new List<(string text, float similarity)>();

        try
        {
            _logger.LogDebug("Finding similar texts for query, searching {Count} candidates", candidates.Count);

            var queryEmbedding = await GenerateEmbeddingAsync(queryText, cancellationToken);
            var similarities = new List<(string text, float similarity)>();

            foreach (var candidate in candidates)
            {
                cancellationToken.ThrowIfCancellationRequested();
                
                var similarity = await CalculateSimilarityAsync(queryEmbedding, candidate.embedding, cancellationToken);
                similarities.Add((candidate.text, similarity));
            }

            var results = similarities
                .OrderByDescending(s => s.similarity)
                .Take(topK)
                .ToList();

            _logger.LogDebug("Found {Count} similar texts", results.Count);
            return results;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error finding similar texts");
            throw;
        }
    }

    private async Task<float[]> GenerateOpenAiEmbeddingAsync(string text, CancellationToken cancellationToken)
    {
        var request = new
        {
            input = text,
            model = _options.ModelName,
            encoding_format = "float"
        };

        _httpClient.DefaultRequestHeaders.Clear();
        _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_options.ApiKey}");

        var response = await ExecuteWithRetryAsync(async () =>
        {
            var json = JsonSerializer.Serialize(request, _jsonOptions);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            return await _httpClient.PostAsync(_options.Endpoint, content, cancellationToken);
        }, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new InvalidOperationException($"OpenAI API error: {response.StatusCode} - {errorContent}");
        }

        var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
        var embeddingResponse = JsonSerializer.Deserialize<OpenAiEmbeddingResponse>(responseContent, _jsonOptions);

        if (embeddingResponse?.data?.Any() != true)
            throw new InvalidOperationException("Invalid response from OpenAI API");

        return embeddingResponse.data[0].embedding;
    }

    private async Task<float[]> GenerateOllamaEmbeddingAsync(string text, CancellationToken cancellationToken)
    {
        var request = new
        {
            model = _options.ModelName,
            prompt = text
        };

        var response = await ExecuteWithRetryAsync(async () =>
        {
            var json = JsonSerializer.Serialize(request, _jsonOptions);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            return await _httpClient.PostAsync(_options.Endpoint, content, cancellationToken);
        }, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new InvalidOperationException($"Ollama API error: {response.StatusCode} - {errorContent}");
        }

        var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
        var embeddingResponse = JsonSerializer.Deserialize<OllamaEmbeddingResponse>(responseContent, _jsonOptions);

        if (embeddingResponse?.embedding == null)
            throw new InvalidOperationException("Invalid response from Ollama API");

        return embeddingResponse.embedding;
    }

    private async Task<List<float[]>> ProcessBatchAsync(List<string> texts, CancellationToken cancellationToken)
    {
        var embeddings = new List<float[]>();

        if (_options.Provider.ToLowerInvariant() == "openai" && _options.SupportsBatchRequests)
        {
            // Use batch API for OpenAI if supported
            embeddings.AddRange(await GenerateOpenAiBatchEmbeddingsAsync(texts, cancellationToken));
        }
        else
        {
            // Process individually
            foreach (var text in texts)
            {
                cancellationToken.ThrowIfCancellationRequested();
                var embedding = await GenerateEmbeddingAsync(text, cancellationToken);
                embeddings.Add(embedding);

                // Small delay between individual requests
                if (_options.DelayBetweenRequestsMs > 0)
                {
                    await Task.Delay(_options.DelayBetweenRequestsMs, cancellationToken);
                }
            }
        }

        return embeddings;
    }

    private async Task<List<float[]>> GenerateOpenAiBatchEmbeddingsAsync(List<string> texts, CancellationToken cancellationToken)
    {
        var request = new
        {
            input = texts,
            model = _options.ModelName,
            encoding_format = "float"
        };

        _httpClient.DefaultRequestHeaders.Clear();
        _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_options.ApiKey}");

        var response = await ExecuteWithRetryAsync(async () =>
        {
            var json = JsonSerializer.Serialize(request, _jsonOptions);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            return await _httpClient.PostAsync(_options.Endpoint, content, cancellationToken);
        }, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new InvalidOperationException($"OpenAI batch API error: {response.StatusCode} - {errorContent}");
        }

        var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
        var embeddingResponse = JsonSerializer.Deserialize<OpenAiEmbeddingResponse>(responseContent, _jsonOptions);

        if (embeddingResponse?.data?.Any() != true)
            throw new InvalidOperationException("Invalid batch response from OpenAI API");

        return embeddingResponse.data.OrderBy(d => d.index).Select(d => d.embedding).ToList();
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

    private class OpenAiEmbeddingResponse
    {
        public OpenAiEmbeddingData[]? data { get; set; }
        public string? model { get; set; }
        public OpenAiUsage? usage { get; set; }
    }

    private class OpenAiEmbeddingData
    {
        public int index { get; set; }
        public float[] embedding { get; set; } = Array.Empty<float>();
        public string? @object { get; set; }
    }

    private class OpenAiUsage
    {
        public int prompt_tokens { get; set; }
        public int total_tokens { get; set; }
    }

    private class OllamaEmbeddingResponse
    {
        public float[]? embedding { get; set; }
    }
}