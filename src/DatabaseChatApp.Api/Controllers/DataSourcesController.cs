using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Api.Contracts;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Services.Interfaces;
using DatabaseChatApp.Core.Storage;
using DatabaseChatApp.Core.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class DataSourcesController : ControllerBase
{
    private readonly IDataSourceScanner _scanner;
    private readonly IDataSourceCatalog _catalog;
    private readonly IDataSourceValidator _validator;
    private readonly IDatabaseService _databaseService;
    private readonly ILogger<DataSourcesController> _logger;

    public DataSourcesController(
        IDataSourceScanner scanner,
        IDataSourceCatalog catalog,
        IDataSourceValidator validator,
        IDatabaseService databaseService,
        ILogger<DataSourcesController> logger)
    {
        _scanner = scanner;
        _catalog = catalog;
        _validator = validator;
        _databaseService = databaseService;
        _logger = logger;
    }

    [HttpPost("scan")]
    public async Task<IActionResult> Scan([FromBody] ScanDataSourcesRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.RootPath))
        {
            return BadRequest(new { message = "RootPath is required." });
        }

        try
        {
            var result = await _scanner.ScanAsync(request.RootPath, cancellationToken).ConfigureAwait(false);
            _catalog.Save(result);
            return Ok(new
            {
                result.Id,
                result.RootPath,
                result.CompletedAt,
                FileCount = result.Files.Count,
                Files = result.Files.Select(f => new
                {
                    f.Id,
                    f.Name,
                    f.FullPath,
                    f.Extension,
                    f.FileType,
                    f.SizeBytes,
                    f.LastModified,
                    f.Tags,
                    f.MimeType,
                    f.RowCount,
                    f.HealthStatus,
                    f.ValidationMessage,
                    f.Description,
                    f.LastValidated
                })
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to scan data sources from {RootPath}", request.RootPath);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    public sealed class ScanDbisamDatabaseRequest
    {
        public string? ConnectionString { get; init; }
    }

    [HttpPost("scan-dbisam")]
    public async Task<IActionResult> ScanDbisamDatabase([FromBody] ScanDbisamDatabaseRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.ConnectionString))
        {
            return BadRequest(new { message = "ConnectionString is required." });
        }

        try
        {
            // Fetch schema from DBISAM database
            var schema = await _databaseService.GetSchemaAsync(
                request.ConnectionString,
                DatabaseType.Dbisam,
                cancellationToken).ConfigureAwait(false);

            _logger.LogInformation("Successfully scanned DBISAM database '{DatabaseName}' with {TableCount} tables",
                schema.Name, schema.Tables.Count);

            return Ok(new
            {
                databaseName = schema.Name,
                databaseType = schema.DatabaseType.ToString(),
                version = schema.Version,
                tableCount = schema.Tables.Count,
                tables = schema.Tables.Select(t => new
                {
                    name = t.Name,
                    schema = t.Schema,
                    columnCount = t.Columns.Count,
                    primaryKeys = t.PrimaryKeys,
                    foreignKeys = t.ForeignKeys.Select(fk => new
                    {
                        constraintName = fk.Name,
                        columnName = fk.ColumnName,
                        referencedTableName = fk.ReferencedTableName,
                        referencedColumnName = fk.ReferencedColumnName
                    }),
                    columns = t.Columns.Select(c => new
                    {
                        c.Name,
                        c.DataType,
                        c.IsNullable,
                        c.IsPrimaryKey,
                        c.IsForeignKey,
                        c.MaxLength,
                        c.DefaultValue
                    })
                })
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to scan DBISAM database");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("scans/{id:guid}")]
    public IActionResult GetScan(Guid id)
    {
        if (_catalog.TryGet(id, out var result))
        {
            return Ok(result);
        }

        return NotFound();
    }

    [HttpGet("scans")]
    public IActionResult ListScans()
    {
        var results = _catalog.List();
        return Ok(results);
    }

    [HttpGet("scans/filter")]
    public IActionResult GetFilteredScans([FromQuery] string[]? tags, [FromQuery] string? healthStatus, [FromQuery] string? fileType)
    {
        try
        {
            var allScans = _catalog.List();
            var allFiles = allScans.SelectMany(s => s.Files);

            // Apply filters
            if (tags != null && tags.Length > 0)
            {
                allFiles = allFiles.Where(f => f.Tags != null && tags.Any(tag => f.Tags.Contains(tag)));
            }

            if (!string.IsNullOrEmpty(healthStatus))
            {
                allFiles = allFiles.Where(f => f.HealthStatus.Equals(healthStatus, StringComparison.OrdinalIgnoreCase));
            }

            if (!string.IsNullOrEmpty(fileType))
            {
                allFiles = allFiles.Where(f => f.FileType.Equals(fileType, StringComparison.OrdinalIgnoreCase));
            }

            var filteredFiles = allFiles.ToList();

            return Ok(new
            {
                TotalFiles = filteredFiles.Count,
                Files = filteredFiles
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to filter scans");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    // Tag management endpoints
    [HttpPatch("files/{fileId:guid}/tags")]
    public IActionResult UpdateTags(Guid fileId, [FromBody] UpdateTagsRequest request)
    {
        try
        {
            _catalog.UpdateTags(fileId, request.Tags);
            return Ok(new { message = "Tags updated successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update tags for file {FileId}", fileId);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPatch("files/{fileId:guid}/description")]
    public IActionResult UpdateDescription(Guid fileId, [FromBody] UpdateDescriptionRequest request)
    {
        try
        {
            _catalog.UpdateDescription(fileId, request.Description);
            return Ok(new { message = "Description updated successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update description for file {FileId}", fileId);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("files/by-tags")]
    public IActionResult GetFilesByTags([FromQuery] string[] tags)
    {
        try
        {
            var files = _catalog.GetByTags(tags ?? Array.Empty<string>());
            return Ok(files);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get files by tags");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("files/by-health/{healthStatus}")]
    public IActionResult GetFilesByHealthStatus(string healthStatus)
    {
        try
        {
            var files = _catalog.GetByHealthStatus(healthStatus);
            return Ok(files);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get files by health status {HealthStatus}", healthStatus);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("tags")]
    public IActionResult GetAvailableTags()
    {
        try
        {
            var tags = _catalog.GetAvailableTags();
            return Ok(tags);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get available tags");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    // Validation endpoints
    [HttpPost("files/validate")]
    public async Task<IActionResult> ValidateFiles([FromBody] ValidateFilesRequest request, CancellationToken cancellationToken)
    {
        try
        {
            // Find the files in the catalog
            var scans = _catalog.List();
            var allFiles = scans.SelectMany(s => s.Files).ToDictionary(f => f.Id);
            var filesToValidate = request.FileIds
                .Where(id => allFiles.ContainsKey(id))
                .Select(id => allFiles[id])
                .ToList();

            if (!filesToValidate.Any())
            {
                return BadRequest(new { message = "No valid files found for validation" });
            }

            var validationResults = await _validator.ValidateBatchAsync(filesToValidate, cancellationToken);
            
            // Update catalog with results
            foreach (var result in validationResults.Zip(filesToValidate, (r, f) => new { Result = r, File = f }))
            {
                _catalog.UpdateValidationResult(result.File.Id, result.Result);
            }
            
            return Ok(validationResults);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to validate files");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPost("files/{fileId:guid}/validate")]
    public async Task<IActionResult> ValidateFile(Guid fileId, CancellationToken cancellationToken)
    {
        try
        {
            // Find the file in the catalog
            var scans = _catalog.List();
            var file = scans.SelectMany(s => s.Files).FirstOrDefault(f => f.Id == fileId);
            
            if (file == null)
            {
                return NotFound(new { message = "File not found" });
            }

            var validationResult = await _validator.ValidateAsync(file, cancellationToken);
            _catalog.UpdateValidationResult(fileId, validationResult);
            
            return Ok(validationResult);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to validate file {FileId}", fileId);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPost("files/validate-batch")]
    public async Task<IActionResult> ValidateFilesBatch([FromBody] ValidateFilesBatchRequest request, CancellationToken cancellationToken)
    {
        try
        {
            // Find the files in the catalog
            var scans = _catalog.List();
            var allFiles = scans.SelectMany(s => s.Files).ToDictionary(f => f.Id);
            var filesToValidate = request.FileIds
                .Where(id => allFiles.ContainsKey(id))
                .Select(id => allFiles[id])
                .ToList();

            if (!filesToValidate.Any())
            {
                return BadRequest(new { message = "No valid files found for validation" });
            }

            var validationResults = await _validator.ValidateBatchAsync(filesToValidate, cancellationToken);
            
            // Update catalog with results
            foreach (var result in validationResults.Zip(filesToValidate, (r, f) => new { Result = r, File = f }))
            {
                _catalog.UpdateValidationResult(result.File.Id, result.Result);
            }
            
            return Ok(validationResults);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to validate files batch");
            return StatusCode(500, new { message = ex.Message });
        }
    }
}
