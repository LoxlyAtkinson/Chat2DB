using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for extracting metadata from files of various types.
/// </summary>
public interface IFileMetadataExtractor
{
    /// <summary>
    /// Determines if the extractor can handle the specified file type.
    /// </summary>
    bool CanHandle(string filePath);

    /// <summary>
    /// Extracts metadata from the specified file asynchronously.
    /// </summary>
    Task<FileMetadata> ExtractMetadataAsync(string filePath, CancellationToken cancellationToken);
}
