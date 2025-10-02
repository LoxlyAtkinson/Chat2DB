using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Storage;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Service for extracting database schemas from various data sources
/// </summary>
public interface ISchemaExtractionService
{
    /// <summary>
    /// Extracts schema from a database file
    /// </summary>
    /// <param name="filePath">Path to the database file</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Database schema information</returns>
    Task<DatabaseSchema> ExtractSchemaAsync(string filePath, CancellationToken cancellationToken = default);

    /// <summary>
    /// Extracts schemas from multiple database files
    /// </summary>
    /// <param name="filePaths">Collection of database file paths</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Dictionary of file paths to their schemas</returns>
    Task<Dictionary<string, DatabaseSchema>> ExtractSchemasAsync(IEnumerable<string> filePaths, CancellationToken cancellationToken = default);

    /// <summary>
    /// Extracts schemas from scan result
    /// </summary>
    /// <param name="scanResult">Data source scan result</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Dictionary of file paths to their schemas</returns>
    Task<Dictionary<string, DatabaseSchema>> ExtractSchemasFromScanAsync(DataSourceScanResult scanResult, CancellationToken cancellationToken = default);

    /// <summary>
    /// Checks if the service can handle the specified file type
    /// </summary>
    /// <param name="filePath">File path to check</param>
    /// <returns>True if the file type is supported</returns>
    bool CanHandleFile(string filePath);
}