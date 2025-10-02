using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Storage;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.DataSources;

public sealed class FileSystemDataSourceScanner : IDataSourceScanner
{
    private readonly IFileMetadataExtractor _metadataExtractor;
    private readonly IDataSourceValidator _validator;
    private readonly ILogger<FileSystemDataSourceScanner> _logger;
    
    public FileSystemDataSourceScanner(
        IFileMetadataExtractor metadataExtractor, 
        IDataSourceValidator validator,
        ILogger<FileSystemDataSourceScanner> logger)
    {
        _metadataExtractor = metadataExtractor ?? throw new ArgumentNullException(nameof(metadataExtractor));
        _validator = validator ?? throw new ArgumentNullException(nameof(validator));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    private static readonly IReadOnlyDictionary<string, string> FileTypeMappings = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
    {
        [".csv"] = "Csv",
        [".tsv"] = "Csv",
        [".json"] = "Json",
        [".parquet"] = "Parquet",
        [".xlsx"] = "Excel",
        [".xls"] = "Excel",
        [".sqlite"] = "SQLite",
        [".db"] = "SQLite",
        [".mdf"] = "SqlServer",
        [".sql"] = "SqlScript",
        [".dat"] = "Dbisam",
        [".idx"] = "DbisamIndex"
    };

    public async Task<DataSourceScanResult> ScanAsync(string rootPath, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rootPath))
        {
            throw new ArgumentException("Root path cannot be empty.", nameof(rootPath));
        }

        if (!Directory.Exists(rootPath))
        {
            throw new DirectoryNotFoundException($"Directory '{rootPath}' was not found.");
        }

        _logger.LogInformation("Starting data source scan for path: {RootPath}", rootPath);

        var files = new List<DataFileDescriptor>();
        var semaphore = new SemaphoreSlim(Environment.ProcessorCount * 2, Environment.ProcessorCount * 2); // Limit concurrent operations

        try
        {
            // First, enumerate all files to get a count for progress tracking
            var filePaths = Directory.EnumerateFiles(rootPath, "*", SearchOption.AllDirectories)
                .Where(IsRelevantFile) // Filter early to avoid processing irrelevant files
                .ToList();

            _logger.LogInformation("Found {FileCount} relevant files to process", filePaths.Count);

            // Process files in parallel with controlled concurrency
            var tasks = filePaths.Select(async filePath =>
            {
                await semaphore.WaitAsync(cancellationToken);
                try
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    return await CreateDescriptorAsync(filePath, cancellationToken);
                }
                finally
                {
                    semaphore.Release();
                }
            });

            var descriptors = await Task.WhenAll(tasks);
            files.AddRange(descriptors.Where(d => d != null)!); // Filter out any null results
            
            _logger.LogInformation("Successfully processed {ProcessedCount} files out of {TotalCount}", 
                files.Count, filePaths.Count);
        }
        finally
        {
            semaphore.Dispose();
        }

        var result = new DataSourceScanResult(
            Guid.NewGuid(),
            Path.GetFullPath(rootPath),
            DateTimeOffset.UtcNow,
            files);

        return result;
    }

    private static bool IsRelevantFile(string filePath)
    {
        try
        {
            var extension = Path.GetExtension(filePath)?.ToLowerInvariant();
            
            // Skip system files and temporary files
            if (string.IsNullOrEmpty(extension))
                return false;
                
            var fileName = Path.GetFileName(filePath);
            if (fileName.StartsWith('.') || fileName.StartsWith('~')) // Hidden or temp files
                return false;
                
            // Only process known data file types
            return FileTypeMappings.ContainsKey(extension);
        }
        catch
        {
            return false; // Skip files that can't be processed
        }
    }

    private async Task<DataFileDescriptor?> CreateDescriptorAsync(string path, CancellationToken cancellationToken)
    {
        try
        {
            // Check cancellation early
            cancellationToken.ThrowIfCancellationRequested();

            var info = new FileInfo(path);
            
            // Skip files that don't exist or are inaccessible
            if (!info.Exists)
            {
                _logger.LogWarning("File not found or inaccessible: {FilePath}", path);
                return null;
            }

            // Skip very large files that might cause memory issues during metadata extraction
            const long maxFileSize = 1024L * 1024 * 1024; // 1GB limit
            if (info.Length > maxFileSize)
            {
                _logger.LogWarning("File too large for metadata extraction: {FilePath} ({SizeBytes} bytes)", path, info.Length);
                
                // Still create descriptor but skip metadata extraction for very large files
                var extension = info.Extension ?? string.Empty;
                var fileType = FileTypeMappings.TryGetValue(extension, out var mapped) ? mapped : "Unknown";
                
                var largeFileDescriptor = new DataFileDescriptor(
                    Guid.NewGuid(),
                    info.Name,
                    info.FullName,
                    extension,
                    info.Length,
                    info.LastWriteTimeUtc,
                    fileType,
                    Tags: null,
                    MimeType: null,
                    RowCount: null,
                    HealthStatus: "Warning", // Mark large files as warning
                    ValidationMessage: "File too large for metadata extraction",
                    Description: "Large file - metadata extraction skipped",
                    LastValidated: null);

                // Validate the large file descriptor
                try
                {
                    var largeFileValidation = await _validator.ValidateAsync(largeFileDescriptor, cancellationToken);
                    return largeFileDescriptor with
                    {
                        HealthStatus = largeFileValidation.HealthStatus,
                        ValidationMessage = largeFileValidation.ValidationMessage,
                        LastValidated = largeFileValidation.ValidatedAt
                    };
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Validation failed for large file: {FilePath}", path);
                    return largeFileDescriptor; // Return original descriptor if validation fails
                }
            }

            var fileExtension = info.Extension ?? string.Empty;
            var detectedFileType = FileTypeMappings.TryGetValue(fileExtension, out var mappedType)
                ? mappedType
                : "Unknown";

            // Extract metadata if the extractor can handle this file type
            string? mimeType = null;
            long? rowCount = null;
            string healthStatus = "Unknown";
            string? validationMessage = null;

            try
            {
                if (_metadataExtractor.CanHandle(path))
                {
                    _logger.LogDebug("Extracting metadata for file: {FilePath}", path);
                    
                    // Use a timeout for metadata extraction to prevent hanging
                    using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                    timeoutCts.CancelAfter(TimeSpan.FromSeconds(30)); // 30 second timeout per file

                    var metadata = await _metadataExtractor.ExtractMetadataAsync(path, timeoutCts.Token);
                    mimeType = metadata.MimeType;
                    rowCount = metadata.RowCount;
                    healthStatus = "Healthy"; // Successfully extracted metadata
                    validationMessage = "Metadata extracted successfully";
                    
                    _logger.LogDebug("Metadata extraction completed for file: {FilePath}", path);
                }
                else
                {
                    _logger.LogDebug("Metadata extractor cannot handle file type: {FilePath}", path);
                    healthStatus = "Warning";
                    validationMessage = "File type not supported for metadata extraction";
                }
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // Re-throw if the main cancellation token was cancelled
                throw;
            }
            catch (OperationCanceledException)
            {
                // Timeout occurred during metadata extraction
                _logger.LogWarning("Metadata extraction timed out for file: {FilePath}", path);
                healthStatus = "Warning";
                validationMessage = "Metadata extraction timed out";
            }
            catch (Exception ex)
            {
                // If metadata extraction fails, continue with basic info
                _logger.LogWarning(ex, "Metadata extraction failed for file: {FilePath}", path);
                healthStatus = "Warning";
                validationMessage = $"Metadata extraction failed: {ex.Message}";
            }

            // Create the initial descriptor candidate
            var descriptorCandidate = new DataFileDescriptor(
                Guid.NewGuid(),
                info.Name,
                info.FullName,
                fileExtension,
                info.Length,
                info.LastWriteTimeUtc,
                detectedFileType,
                Tags: null, // Tags can be added later through the catalog interface
                MimeType: mimeType,
                RowCount: rowCount,
                HealthStatus: healthStatus,
                ValidationMessage: validationMessage,
                Description: null,
                LastValidated: DateTimeOffset.UtcNow);

            // Call validation on the descriptor candidate
            try
            {
                _logger.LogDebug("Validating descriptor for file: {FilePath}", path);
                
                var validationResult = await _validator.ValidateAsync(descriptorCandidate, cancellationToken);
                
                // Update the descriptor with validation results
                var finalDescriptor = descriptorCandidate with
                {
                    HealthStatus = validationResult.HealthStatus,
                    ValidationMessage = validationResult.ValidationMessage,
                    LastValidated = validationResult.ValidatedAt
                };

                _logger.LogDebug("Validation completed for file: {FilePath} - Status: {HealthStatus}", 
                    path, validationResult.HealthStatus);

                return finalDescriptor;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Validation failed for file: {FilePath}", path);
                
                // If validation fails, update the health status to reflect the validation failure
                return descriptorCandidate with
                {
                    HealthStatus = "Error",
                    ValidationMessage = $"Validation failed: {ex.Message}",
                    LastValidated = DateTimeOffset.UtcNow
                };
            }
        }
        catch (OperationCanceledException)
        {
            // Re-throw cancellation exceptions
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create descriptor for file: {FilePath}", path);
            // Skip files that cause exceptions during processing
            return null;
        }
    }
}
