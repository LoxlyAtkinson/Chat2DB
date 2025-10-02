using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Storage;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DatabaseChatApp.Api.Controllers;

/// <summary>
/// Controller for data scanning and schema extraction operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public sealed class DataScanController : ControllerBase
{
    private readonly IDataSourceScanner _dataSourceScanner;
    private readonly ISchemaExtractionService _schemaExtractionService;

    public DataScanController(
        IDataSourceScanner dataSourceScanner,
        ISchemaExtractionService schemaExtractionService)
    {
        _dataSourceScanner = dataSourceScanner ?? throw new ArgumentNullException(nameof(dataSourceScanner));
        _schemaExtractionService = schemaExtractionService ?? throw new ArgumentNullException(nameof(schemaExtractionService));
    }

    /// <summary>
    /// Scans a folder for database files
    /// </summary>
    /// <param name="request">Folder scan request</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Scan result with discovered files</returns>
    [HttpPost("scan-folder")]
    [ProducesResponseType(typeof(DataSourceScanResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<DataSourceScanResult>> ScanFolderAsync(
        [FromBody] ScanFolderRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!Directory.Exists(request.FolderPath))
            {
                return NotFound($"Directory not found: {request.FolderPath}");
            }

            var result = await _dataSourceScanner.ScanAsync(request.FolderPath, cancellationToken);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (DirectoryNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex)
        {
            return StatusCode(StatusCodes.Status500InternalServerError, 
                new ProblemDetails 
                { 
                    Title = "Internal Server Error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status500InternalServerError
                });
        }
    }

    /// <summary>
    /// Extracts schema from a specific database file
    /// </summary>
    /// <param name="request">Schema extraction request</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Database schema</returns>
    [HttpPost("extract-schema")]
    [ProducesResponseType(typeof(DatabaseSchema), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<DatabaseSchema>> ExtractSchemaAsync(
        [FromBody] ExtractSchemaRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!System.IO.File.Exists(request.FilePath))
            {
                return NotFound($"File not found: {request.FilePath}");
            }

            if (!_schemaExtractionService.CanHandleFile(request.FilePath))
            {
                return BadRequest($"Unsupported file type: {Path.GetExtension(request.FilePath)}");
            }

            var schema = await _schemaExtractionService.ExtractSchemaAsync(request.FilePath, cancellationToken);
            return Ok(schema);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (FileNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (NotSupportedException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            return StatusCode(StatusCodes.Status500InternalServerError,
                new ProblemDetails
                {
                    Title = "Internal Server Error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status500InternalServerError
                });
        }
    }

    /// <summary>
    /// Extracts schemas from multiple database files
    /// </summary>
    /// <param name="request">Bulk schema extraction request</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Dictionary of file paths to their schemas</returns>
    [HttpPost("extract-schemas-bulk")]
    [ProducesResponseType(typeof(Dictionary<string, DatabaseSchema>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<Dictionary<string, DatabaseSchema>>> ExtractSchemasBulkAsync(
        [FromBody] ExtractSchemasBulkRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var schemas = await _schemaExtractionService.ExtractSchemasAsync(request.FilePaths, cancellationToken);
            return Ok(schemas);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            return StatusCode(StatusCodes.Status500InternalServerError,
                new ProblemDetails
                {
                    Title = "Internal Server Error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status500InternalServerError
                });
        }
    }

    /// <summary>
    /// Performs full scan and schema extraction workflow
    /// </summary>
    /// <param name="request">Complete workflow request</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Scan result with extracted schemas</returns>
    [HttpPost("scan-and-extract")]
    [ProducesResponseType(typeof(ScanAndExtractResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ScanAndExtractResult>> ScanAndExtractAsync(
        [FromBody] ScanFolderRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!Directory.Exists(request.FolderPath))
            {
                return NotFound($"Directory not found: {request.FolderPath}");
            }

            // Step 1: Scan folder for files
            var scanResult = await _dataSourceScanner.ScanAsync(request.FolderPath, cancellationToken);

            // Step 2: Extract schemas from discovered database files
            var schemas = await _schemaExtractionService.ExtractSchemasFromScanAsync(scanResult, cancellationToken);

            var result = new ScanAndExtractResult
            {
                ScanResult = scanResult,
                Schemas = schemas,
                DatabaseFileCount = schemas.Count,
                TotalTableCount = schemas.Values.Sum(s => s.Tables.Count),
                SupportedFileTypes = schemas.Keys.Select(Path.GetExtension).Distinct().ToList()
            };

            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (DirectoryNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex)
        {
            return StatusCode(StatusCodes.Status500InternalServerError,
                new ProblemDetails
                {
                    Title = "Internal Server Error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status500InternalServerError
                });
        }
    }

    /// <summary>
    /// Gets supported file types for schema extraction
    /// </summary>
    /// <returns>List of supported file extensions</returns>
    [HttpGet("supported-types")]
    [ProducesResponseType(typeof(SupportedTypesResult), StatusCodes.Status200OK)]
    public ActionResult<SupportedTypesResult> GetSupportedTypes()
    {
        var supportedTypes = new List<string> { ".sqlite", ".db", ".sqlite3", ".db3" };
        
        var result = new SupportedTypesResult
        {
            SupportedExtensions = supportedTypes,
            Description = "Currently supported database file types for schema extraction"
        };

        return Ok(result);
    }
}

// Request/Response DTOs
public sealed record ScanFolderRequest([Required] string FolderPath);

public sealed record ExtractSchemaRequest([Required] string FilePath);

public sealed record ExtractSchemasBulkRequest([Required] IReadOnlyList<string> FilePaths);

public sealed class ScanAndExtractResult
{
    public required DataSourceScanResult ScanResult { get; init; }
    public required Dictionary<string, DatabaseSchema> Schemas { get; init; }
    public required int DatabaseFileCount { get; init; }
    public required int TotalTableCount { get; init; }
    public required IReadOnlyList<string> SupportedFileTypes { get; init; }
}

public sealed class SupportedTypesResult
{
    public required IReadOnlyList<string> SupportedExtensions { get; init; }
    public required string Description { get; init; }
}