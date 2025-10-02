using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Services;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.Memory;

/// <summary>
/// Simple embedding service using basic text features (for prototype/testing)
/// In production, this would use a proper embedding model like OpenAI's text-embedding-ada-002
/// </summary>
public sealed class SimpleEmbeddingService : IEmbeddingService
{
    private readonly ILogger<SimpleEmbeddingService> _logger;
    private const int EmbeddingDimensions = 384; // Common embedding dimension size

    public SimpleEmbeddingService(ILogger<SimpleEmbeddingService> logger)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(text))
            return Task.FromResult(new float[EmbeddingDimensions]);

        // This is a simple implementation for testing
        // In production, you would call an actual embedding model
        var embedding = GenerateSimpleEmbedding(text);
        return Task.FromResult(embedding);
    }

    public async Task<List<float[]>> GenerateBatchEmbeddingsAsync(List<string> texts, CancellationToken cancellationToken = default)
    {
        var results = new List<float[]>();
        foreach (var text in texts)
        {
            var embedding = await GenerateEmbeddingAsync(text, cancellationToken);
            results.Add(embedding);
        }
        return results;
    }

    public Task<float> CalculateSimilarityAsync(float[] embedding1, float[] embedding2, CancellationToken cancellationToken = default)
    {
        if (embedding1.Length != embedding2.Length)
            throw new ArgumentException("Embeddings must have the same dimensions");

        var similarity = CosineSimilarity(embedding1, embedding2);
        return Task.FromResult(similarity);
    }

    public async Task<List<(string text, float similarity)>> FindSimilarTextsAsync(
        string queryText, 
        List<(string text, float[] embedding)> candidates, 
        int topK, 
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(queryText) || !candidates.Any())
            return new List<(string text, float similarity)>();

        var queryEmbedding = await GenerateEmbeddingAsync(queryText, cancellationToken);
        
        var similarities = candidates
            .Select(candidate => new { 
                Text = candidate.text, 
                Similarity = CosineSimilarity(queryEmbedding, candidate.embedding) 
            })
            .OrderByDescending(x => x.Similarity)
            .Take(topK)
            .Select(x => (x.Text, x.Similarity))
            .ToList();

        return similarities;
    }

    // Legacy methods for backward compatibility
    public async Task<List<float[]>> GenerateEmbeddingsAsync(IEnumerable<string> texts, CancellationToken cancellationToken = default)
    {
        return await GenerateBatchEmbeddingsAsync(texts.ToList(), cancellationToken);
    }

    public float CalculateSimilarity(float[] embedding1, float[] embedding2)
    {
        return CalculateSimilarityAsync(embedding1, embedding2).Result;
    }

    public Task<List<(int Index, float Similarity)>> FindSimilarEmbeddingsAsync(float[] queryEmbedding, IEnumerable<float[]> embeddings, int topK = 5, CancellationToken cancellationToken = default)
    {
        var similarities = embeddings
            .Select((embedding, index) => new { Index = index, Similarity = CosineSimilarity(queryEmbedding, embedding) })
            .OrderByDescending(x => x.Similarity)
            .Take(topK)
            .Select(x => (x.Index, x.Similarity))
            .ToList();

        return Task.FromResult(similarities);
    }

    public int GetEmbeddingDimensions() => EmbeddingDimensions;

    private float[] GenerateSimpleEmbedding(string text)
    {
        // This is a very basic embedding implementation for testing
        // It combines several simple text features to create a vector representation

        var embedding = new float[EmbeddingDimensions];
        var normalizedText = text.ToLowerInvariant();

        // Feature 1: Character n-gram features (first 100 dimensions)
        var charNgrams = ExtractCharacterNgrams(normalizedText, 3);
        for (int i = 0; i < Math.Min(100, charNgrams.Count); i++)
        {
            embedding[i] = (float)charNgrams.ElementAt(i).Value / text.Length;
        }

        // Feature 2: Word features (next 100 dimensions)
        var words = normalizedText.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var wordFeatures = ExtractWordFeatures(words);
        for (int i = 0; i < Math.Min(100, wordFeatures.Length); i++)
        {
            embedding[100 + i] = wordFeatures[i];
        }

        // Feature 3: SQL-specific features (next 100 dimensions)
        var sqlFeatures = ExtractSqlFeatures(normalizedText);
        for (int i = 0; i < Math.Min(100, sqlFeatures.Length); i++)
        {
            embedding[200 + i] = sqlFeatures[i];
        }

        // Feature 4: Semantic features (remaining dimensions)
        var semanticFeatures = ExtractSemanticFeatures(normalizedText);
        for (int i = 0; i < Math.Min(EmbeddingDimensions - 300, semanticFeatures.Length); i++)
        {
            embedding[300 + i] = semanticFeatures[i];
        }

        // Normalize the embedding vector
        return NormalizeVector(embedding);
    }

    private Dictionary<string, int> ExtractCharacterNgrams(string text, int n)
    {
        var ngrams = new Dictionary<string, int>();
        
        for (int i = 0; i <= text.Length - n; i++)
        {
            var ngram = text.Substring(i, n);
            ngrams[ngram] = ngrams.GetValueOrDefault(ngram, 0) + 1;
        }

        return ngrams;
    }

    private float[] ExtractWordFeatures(string[] words)
    {
        var features = new float[100];
        
        if (words.Length == 0) return features;

        // Average word length
        features[0] = (float)words.Average(w => w.Length);
        
        // Number of words
        features[1] = Math.Min(words.Length / 20.0f, 1.0f); // Normalized
        
        // Presence of common query words
        var queryWords = new[] { "select", "from", "where", "join", "group", "order", "having", "count", "sum", "avg" };
        for (int i = 0; i < queryWords.Length && i < 10; i++)
        {
            features[2 + i] = words.Contains(queryWords[i]) ? 1.0f : 0.0f;
        }

        // Hash-based features for remaining dimensions
        for (int i = 12; i < features.Length; i++)
        {
            var hash = 0;
            foreach (var word in words)
            {
                hash ^= ComputeStableWordHash(word) * (i + 1);
            }
            features[i] = Math.Abs(hash % 1000) / 1000.0f;
        }

        return features;
    }

    private float[] ExtractSqlFeatures(string text)
    {
        var features = new float[100];

        var sqlKeywords = new[] { 
            "select", "from", "where", "join", "inner", "left", "right", "outer",
            "group", "order", "having", "count", "sum", "avg", "max", "min",
            "distinct", "limit", "offset", "union", "intersect", "except"
        };

        // SQL keyword presence
        for (int i = 0; i < Math.Min(sqlKeywords.Length, 50); i++)
        {
            features[i] = text.Contains(sqlKeywords[i]) ? 1.0f : 0.0f;
        }

        // SQL patterns
        features[50] = text.Contains("select *") ? 1.0f : 0.0f;
        features[51] = text.Contains("count(") ? 1.0f : 0.0f;
        features[52] = text.Contains("group by") ? 1.0f : 0.0f;
        features[53] = text.Contains("order by") ? 1.0f : 0.0f;
        features[54] = text.Contains("join") ? 1.0f : 0.0f;

        return features;
    }

    private float[] ExtractSemanticFeatures(string text)
    {
        var features = new float[84]; // Remaining dimensions

        // Question type detection
        features[0] = text.StartsWith("what") ? 1.0f : 0.0f;
        features[1] = text.StartsWith("how") ? 1.0f : 0.0f;
        features[2] = text.StartsWith("show") ? 1.0f : 0.0f;
        features[3] = text.StartsWith("list") ? 1.0f : 0.0f;
        features[4] = text.StartsWith("find") ? 1.0f : 0.0f;
        features[5] = text.StartsWith("get") ? 1.0f : 0.0f;

        // Intent detection
        features[10] = text.Contains("total") || text.Contains("sum") ? 1.0f : 0.0f;
        features[11] = text.Contains("average") || text.Contains("avg") ? 1.0f : 0.0f;
        features[12] = text.Contains("count") || text.Contains("number") ? 1.0f : 0.0f;
        features[13] = text.Contains("list") || text.Contains("show") ? 1.0f : 0.0f;

        // Use a simple hash for remaining features
        using var sha256 = SHA256.Create();
        var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(text));
        
        for (int i = 20; i < features.Length && i - 20 < hashBytes.Length; i++)
        {
            features[i] = hashBytes[i - 20] / 255.0f;
        }

        return features;
    }

    private static float[] NormalizeVector(float[] vector)
    {
        var magnitude = (float)Math.Sqrt(vector.Sum(x => x * x));
        if (magnitude == 0) return vector;

        for (int i = 0; i < vector.Length; i++)
        {
            vector[i] /= magnitude;
        }

        return vector;
    }

    private static float CosineSimilarity(float[] vector1, float[] vector2)
    {
        if (vector1.Length != vector2.Length)
            throw new ArgumentException("Vectors must have the same length");

        float dotProduct = 0.0f;
        float magnitude1 = 0.0f;
        float magnitude2 = 0.0f;

        for (int i = 0; i < vector1.Length; i++)
        {
            dotProduct += vector1[i] * vector2[i];
            magnitude1 += vector1[i] * vector1[i];
            magnitude2 += vector2[i] * vector2[i];
        }

        magnitude1 = (float)Math.Sqrt(magnitude1);
        magnitude2 = (float)Math.Sqrt(magnitude2);

        if (magnitude1 == 0.0f || magnitude2 == 0.0f)
            return 0.0f;

        return dotProduct / (magnitude1 * magnitude2);
    }

    private static int ComputeStableWordHash(string word)
    {
        using var sha256 = SHA256.Create();
        var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(word));
        return BitConverter.ToInt32(hashBytes, 0);
    }
}