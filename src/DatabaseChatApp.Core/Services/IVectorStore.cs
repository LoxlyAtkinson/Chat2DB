using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for vector database operations providing semantic search and similarity matching capabilities.
/// Supports storing embeddings with metadata, performing similarity searches, and managing vector collections.
/// </summary>
public interface IVectorStore
{
    /// <summary>
    /// Stores a vector embedding with associated metadata in the vector database.
    /// </summary>
    /// <param name="id">Unique identifier for the vector</param>
    /// <param name="embedding">Vector embedding as float array</param>
    /// <param name="metadata">Additional metadata associated with the vector</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task StoreEmbeddingAsync(string id, float[] embedding, Dictionary<string, object> metadata, CancellationToken cancellationToken);

    /// <summary>
    /// Searches for vectors similar to the query embedding using cosine similarity or other distance metrics.
    /// Supports filtering by metadata attributes and returns top-k most similar results.
    /// </summary>
    /// <param name="queryEmbedding">Query vector embedding</param>
    /// <param name="topK">Number of top results to return</param>
    /// <param name="filters">Optional metadata filters for search refinement</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of similar vectors with similarity scores and metadata</returns>
    Task<List<VectorSearchResult>> SearchSimilarAsync(float[] queryEmbedding, int topK, Dictionary<string, object>? filters, CancellationToken cancellationToken);

    /// <summary>
    /// Deletes a vector embedding from the database.
    /// </summary>
    /// <param name="id">Identifier of the vector to delete</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task DeleteEmbeddingAsync(string id, CancellationToken cancellationToken);

    /// <summary>
    /// Updates metadata for an existing vector without changing the embedding.
    /// </summary>
    /// <param name="id">Identifier of the vector to update</param>
    /// <param name="metadata">New metadata to associate with the vector</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task UpdateMetadataAsync(string id, Dictionary<string, object> metadata, CancellationToken cancellationToken);

    /// <summary>
    /// Retrieves statistics about the vector collection including size, dimensions, and performance metrics.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Collection statistics and metadata</returns>
    Task<VectorCollectionStats> GetCollectionStatsAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Creates a new vector collection with specified dimensions for organizing different types of embeddings.
    /// </summary>
    /// <param name="name">Name of the collection to create</param>
    /// <param name="dimensions">Dimension size of vectors in this collection</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task CreateCollectionAsync(string name, int dimensions, CancellationToken cancellationToken);

    /// <summary>
    /// Deletes an entire vector collection and all contained embeddings.
    /// </summary>
    /// <param name="name">Name of the collection to delete</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    Task DeleteCollectionAsync(string name, CancellationToken cancellationToken);
}