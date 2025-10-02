using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;

namespace DatabaseChatApp.Infrastructure.Services.DataSources;

public class DefaultFileMetadataExtractor : IFileMetadataExtractor
{
    private const int SampleSize = 1024; // Read first 1KB for sampling

    public bool CanHandle(string filePath)
    {
        var ext = Path.GetExtension(filePath)?.ToLowerInvariant();
        return ext is ".csv" or ".tsv" or ".json" or ".xlsx" or ".xls" or ".sqlite";
    }

    public async Task<FileMetadata> ExtractMetadataAsync(string filePath, CancellationToken cancellationToken)
    {
        try
        {
            var fileInfo = new FileInfo(filePath);
            var ext = fileInfo.Extension.ToLowerInvariant();
            
            var mimeType = ext switch
            {
                ".csv" => "text/csv",
                ".tsv" => "text/tab-separated-values",
                ".json" => "application/json",
                ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ".xls" => "application/vnd.ms-excel",
                ".sqlite" => "application/x-sqlite3",
                _ => "application/octet-stream"
            };

            var estimatedSize = fileInfo.Length;
            
            // Extract format-specific metadata
            var (rowCount, columnCount, hasHeaders, encoding, additionalProps) = await ExtractFormatSpecificMetadata(filePath, ext, cancellationToken);

            var combinedProperties = new Dictionary<string, object>
            {
                ["FileExtension"] = ext,
                ["LastModified"] = fileInfo.LastWriteTimeUtc.ToString("O")
            };

            if (additionalProps != null)
            {
                foreach (var kvp in additionalProps)
                {
                    combinedProperties[kvp.Key] = kvp.Value;
                }
            }

            return new FileMetadata(
                MimeType: mimeType,
                RowCount: rowCount,
                ColumnCount: columnCount,
                EstimatedSize: estimatedSize,
                Encoding: encoding,
                HasHeaders: hasHeaders,
                AdditionalProperties: combinedProperties
            );
        }
        catch (Exception ex)
        {
            // Return basic metadata on error
            return new FileMetadata(
                MimeType: "application/octet-stream",
                RowCount: null,
                ColumnCount: null,
                EstimatedSize: new FileInfo(filePath).Length,
                Encoding: null,
                HasHeaders: null,
                AdditionalProperties: new Dictionary<string, object>
                {
                    ["Error"] = ex.Message
                }
            );
        }
    }

    private async Task<(long? rowCount, int? columnCount, bool? hasHeaders, string? encoding, Dictionary<string, object>? additionalProps)> ExtractFormatSpecificMetadata(
        string filePath, string extension, CancellationToken cancellationToken)
    {
        return extension switch
        {
            ".csv" or ".tsv" => await ExtractCsvMetadata(filePath, extension, cancellationToken),
            ".json" => await ExtractJsonMetadata(filePath, cancellationToken),
            ".xlsx" or ".xls" => await ExtractExcelMetadata(filePath, cancellationToken),
            ".sqlite" => await ExtractSqliteMetadata(filePath, cancellationToken),
            _ => (null, null, null, null, null)
        };
    }

    private async Task<(long? rowCount, int? columnCount, bool? hasHeaders, string? encoding, Dictionary<string, object>? additionalProps)> ExtractCsvMetadata(
        string filePath, string extension, CancellationToken cancellationToken)
    {
        try
        {
            var delimiter = extension == ".tsv" ? '\t' : ',';
            var encoding = Encoding.UTF8;
            
            using var reader = new StreamReader(filePath, encoding);
            
            // Read first few lines to determine structure
            var firstLine = await reader.ReadLineAsync();
            if (string.IsNullOrEmpty(firstLine))
                return (0, 0, false, encoding.WebName, null);

            var columnCount = firstLine.Split(delimiter).Length;
            
            // Simple heuristic to detect headers
            var secondLine = await reader.ReadLineAsync();
            var hasHeaders = secondLine != null && IsLikelyHeader(firstLine, secondLine, delimiter);
            
            // Estimate row count by sampling
            var estimatedRowCount = await EstimateRowCount(filePath, encoding, cancellationToken);
            
            var additionalProps = new Dictionary<string, object>
            {
                ["Delimiter"] = delimiter == '\t' ? "Tab" : "Comma"
            };
            
            return (estimatedRowCount, columnCount, hasHeaders, encoding.WebName, additionalProps);
        }
        catch (Exception ex)
        {
            var errorProps = new Dictionary<string, object>
            {
                ["Error"] = ex.Message
            };
            return (null, null, null, null, errorProps);
        }
    }

    private async Task<(long? rowCount, int? columnCount, bool? hasHeaders, string? encoding, Dictionary<string, object>? additionalProps)> ExtractJsonMetadata(
        string filePath, CancellationToken cancellationToken)
    {
        try
        {
            using var reader = new StreamReader(filePath, Encoding.UTF8);
            var buffer = new char[SampleSize];
            var charsRead = await reader.ReadAsync(buffer, 0, SampleSize);
            var sampleText = new string(buffer, 0, charsRead);
            
            var additionalProps = new Dictionary<string, object>();
            
            // Simple detection: if it starts with '[', assume array of objects
            if (sampleText.TrimStart().StartsWith('['))
            {
                // This is a rough estimate - would need full parsing for accuracy
                var estimatedRows = sampleText.Count(c => c == '{');
                additionalProps["JsonType"] = "Array";
                return (estimatedRows, null, null, "utf-8", additionalProps);
            }
            
            additionalProps["JsonType"] = "Object";
            return (1, null, null, "utf-8", additionalProps); // Single JSON object
        }
        catch (Exception ex)
        {
            var errorProps = new Dictionary<string, object>
            {
                ["Error"] = ex.Message
            };
            return (null, null, null, null, errorProps);
        }
    }

    private async Task<(long? rowCount, int? columnCount, bool? hasHeaders, string? encoding, Dictionary<string, object>? additionalProps)> ExtractExcelMetadata(
        string filePath, CancellationToken cancellationToken)
    {
        try
        {
            // For now, return MIME type and estimated size only
            // Full Excel reading would require ExcelDataReader or similar lightweight dependency
            var additionalProperties = new Dictionary<string, object>
            {
                ["Note"] = "Excel metadata extraction requires ExcelDataReader package"
            };
            
            // Basic file analysis - Excel files are ZIP containers
            // We can estimate complexity by file size
            var fileInfo = new FileInfo(filePath);
            var estimatedComplexity = fileInfo.Length > 1_000_000 ? "Large" : "Small";
            additionalProperties["EstimatedComplexity"] = estimatedComplexity;
            
            return (null, null, true, null, additionalProperties); // Assume headers for Excel files
        }
        catch (Exception ex)
        {
            var errorProps = new Dictionary<string, object>
            {
                ["Error"] = ex.Message
            };
            return (null, null, null, null, errorProps);
        }
    }

    private async Task<(long? rowCount, int? columnCount, bool? hasHeaders, string? encoding, Dictionary<string, object>? additionalProps)> ExtractSqliteMetadata(
        string filePath, CancellationToken cancellationToken)
    {
        try
        {
            // Basic SQLite file analysis without requiring Microsoft.Data.Sqlite package
            var additionalProperties = new Dictionary<string, object>
            {
                ["Note"] = "SQLite metadata extraction requires Microsoft.Data.Sqlite package"
            };
            
            // Basic file analysis - check if it's a valid SQLite file by reading the header
            var fileInfo = new FileInfo(filePath);
            var buffer = new byte[16]; // SQLite header is 16 bytes
            
            using var fileStream = new FileStream(filePath, FileMode.Open, FileAccess.Read, FileShare.Read);
            var bytesRead = await fileStream.ReadAsync(buffer, 0, 16, cancellationToken);
            
            if (bytesRead >= 16)
            {
                var header = System.Text.Encoding.ASCII.GetString(buffer);
                if (header.StartsWith("SQLite format 3"))
                {
                    additionalProperties["IsValidSQLite"] = true;
                    additionalProperties["SQLiteVersion"] = "3.x";
                    
                    // Estimate complexity by file size
                    var estimatedComplexity = fileInfo.Length > 10_000_000 ? "Large" : "Small";
                    additionalProperties["EstimatedComplexity"] = estimatedComplexity;
                    
                    return (null, null, null, null, additionalProperties);
                }
                else
                {
                    additionalProperties["IsValidSQLite"] = false;
                    additionalProperties["Error"] = "Invalid SQLite file header";
                }
            }
            else
            {
                additionalProperties["IsValidSQLite"] = false;
                additionalProperties["Error"] = "File too small to be valid SQLite database";
            }
            
            return (null, null, null, null, additionalProperties);
        }
        catch (Exception ex)
        {
            // Handle file locks, corruption, etc. gracefully
            var errorProperties = new Dictionary<string, object>
            {
                ["Error"] = $"SQLite file analysis error: {ex.Message}"
            };
            
            return (null, null, null, null, errorProperties);
        }
    }

    private static bool IsLikelyHeader(string firstLine, string secondLine, char delimiter)
    {
        var firstCells = firstLine.Split(delimiter);
        var secondCells = secondLine.Split(delimiter);
        
        if (firstCells.Length != secondCells.Length)
            return false;
            
        // If first line has mostly text and second has numbers, likely header
        var firstHasNumbers = firstCells.Any(cell => double.TryParse(cell.Trim(), out _));
        var secondHasNumbers = secondCells.Any(cell => double.TryParse(cell.Trim(), out _));
        
        return !firstHasNumbers && secondHasNumbers;
    }

    private static async Task<long> EstimateRowCount(string filePath, Encoding encoding, CancellationToken cancellationToken)
    {
        try
        {
            using var reader = new StreamReader(filePath, encoding);
            long lineCount = 0;
            
            // Sample first portion to estimate
            var buffer = new char[SampleSize * 10];
            var charsRead = await reader.ReadAsync(buffer, 0, buffer.Length);
            
            if (charsRead == 0)
                return 0;
                
            var linesInSample = new string(buffer, 0, charsRead).Count(c => c == '\n');
            
            if (charsRead < buffer.Length)
            {
                // File is small enough, count actual lines
                reader.BaseStream.Seek(0, SeekOrigin.Begin);
                while (await reader.ReadLineAsync() != null)
                {
                    lineCount++;
                    cancellationToken.ThrowIfCancellationRequested();
                }
                return lineCount;
            }
            
            // Estimate based on sample
            var fileSize = new FileInfo(filePath).Length;
            var bytesPerLine = (double)charsRead / linesInSample;
            return (long)(fileSize / bytesPerLine);
        }
        catch
        {
            return 0;
        }
    }
}
