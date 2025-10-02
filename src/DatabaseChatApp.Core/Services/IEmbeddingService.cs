using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for generating text embeddings using various AI providers.
/// Supports single text embeddings, batch processing, similarity calculations, and semantic search.
/// </summary>
public interface IEmbeddingService
{
    /// <summary>
    /// Generates a vector embedding for the given text using the configured AI provider.
    /// </summary>
    /// <param name="text">Input text to embed</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Vector embedding as float array</returns>
    Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken cancellationToken = default);

    /// <summary>
    /// Generates vector embeddings for multiple texts in batches for efficiency.
    /// Handles rate limiting and respects API quotas.
    /// </summary>
    /// <param name="texts">List of texts to embed</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of vector embeddings corresponding to input texts</returns>
    Task<List<float[]>> GenerateBatchEmbeddingsAsync(List<string> texts, CancellationToken cancellationToken = default);

    /// <summary>
    /// Calculates cosine similarity between two vector embeddings.
    /// Returns a value between -1 and 1, where 1 indicates identical vectors.
    /// </summary>
    /// <param name="embedding1">First vector embedding</param>
    /// <param name="embedding2">Second vector embedding</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Similarity score between -1 and 1</returns>
    Task<float> CalculateSimilarityAsync(float[] embedding1, float[] embedding2, CancellationToken cancellationToken = default);

    /// <summary>
    /// Finds the most similar texts to a query from a set of candidate texts with pre-computed embeddings.
    /// Returns results ranked by similarity score in descending order.
    /// </summary>
    /// <param name="queryText">Query text to search for</param>
    /// <param name="candidates">List of candidate texts with their embeddings</param>
    /// <param name="topK">Number of top similar results to return</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of similar texts with similarity scores</returns>
    Task<List<(string text, float similarity)>> FindSimilarTextsAsync(
        string queryText, 
        List<(string text, float[] embedding)> candidates, 
        int topK, 
        CancellationToken cancellationToken = default);
}