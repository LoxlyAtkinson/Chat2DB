using System;
using System.Collections.Generic;
using System.Data.SQLite;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Storage;

namespace DatabaseChatApp.Infrastructure.Services.Database;

/// <summary>
/// SQLite-specific schema extraction service
/// </summary>
public sealed class SqliteSchemaExtractionService : ISchemaExtractionService
{
    private static readonly HashSet<string> SupportedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".sqlite", ".db", ".sqlite3", ".db3"
    };

    public bool CanHandleFile(string filePath)
    {
        if (string.IsNullOrWhiteSpace(filePath))
            return false;

        var extension = Path.GetExtension(filePath);
        return SupportedExtensions.Contains(extension);
    }

    public async Task<DatabaseSchema> ExtractSchemaAsync(string filePath, CancellationToken cancellationToken = default)
    {
        if (!CanHandleFile(filePath))
            throw new ArgumentException($"Unsupported file type: {filePath}", nameof(filePath));

        if (!File.Exists(filePath))
            throw new FileNotFoundException($"Database file not found: {filePath}");

        try
        {
            var connectionString = $"Data Source={filePath};Mode=ReadOnly;";
            
            using var connection = new SQLiteConnection(connectionString);
            await connection.OpenAsync(cancellationToken);

            var tableDefinitions = await GetTablesAsync(connection, cancellationToken);
            // Convert TableDefinition to TableSchema - for now return empty schema
            // TODO: Implement proper TableDefinition to TableSchema conversion
            return new DatabaseSchema();
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException($"Failed to extract schema from {filePath}: {ex.Message}", ex);
        }
    }

    public async Task<Dictionary<string, DatabaseSchema>> ExtractSchemasAsync(IEnumerable<string> filePaths, CancellationToken cancellationToken = default)
    {
        var results = new Dictionary<string, DatabaseSchema>();
        
        foreach (var filePath in filePaths.Where(CanHandleFile))
        {
            try
            {
                var schema = await ExtractSchemaAsync(filePath, cancellationToken);
                results[filePath] = schema;
            }
            catch (Exception)
            {
                // Log error but continue processing other files
                results[filePath] = DatabaseSchema.Empty;
            }
        }

        return results;
    }

    public async Task<Dictionary<string, DatabaseSchema>> ExtractSchemasFromScanAsync(DataSourceScanResult scanResult, CancellationToken cancellationToken = default)
    {
        var databaseFiles = scanResult.Files
            .Where(f => f.FileType == "SQLite" || CanHandleFile(f.FullPath))
            .Select(f => f.FullPath);

        return await ExtractSchemasAsync(databaseFiles, cancellationToken);
    }

    private async Task<IReadOnlyList<TableDefinition>> GetTablesAsync(SQLiteConnection connection, CancellationToken cancellationToken)
    {
        var tables = new List<TableDefinition>();

        // Get all table names
        const string getTablesQuery = @"
            SELECT name 
            FROM sqlite_master 
            WHERE type = 'table' 
            AND name NOT LIKE 'sqlite_%'
            ORDER BY name";

        using var tableCommand = new SQLiteCommand(getTablesQuery, connection);
        using var tableReader = await tableCommand.ExecuteReaderAsync(cancellationToken);

        var tableNames = new List<string>();
        while (await tableReader.ReadAsync(cancellationToken))
        {
            tableNames.Add(tableReader.GetString(0)); // "name" column
        }

        // Get columns for each table
        foreach (var tableName in tableNames)
        {
            var columns = await GetTableColumnsAsync(connection, tableName, cancellationToken);
            tables.Add(new TableDefinition(tableName, columns));
        }

        return tables;
    }

    private async Task<IReadOnlyList<ColumnDefinition>> GetTableColumnsAsync(SQLiteConnection connection, string tableName, CancellationToken cancellationToken)
    {
        var columns = new List<ColumnDefinition>();

        var pragmaQuery = $"PRAGMA table_info([{tableName}])";
        using var command = new SQLiteCommand(pragmaQuery, connection);
        using var reader = await command.ExecuteReaderAsync(cancellationToken);

        while (await reader.ReadAsync(cancellationToken))
        {
            var name = reader.GetString(1); // "name" column
            var type = reader.GetString(2); // "type" column  
            var notNull = reader.GetBoolean(3); // "notnull" column
            var isNullable = !notNull;

            columns.Add(new ColumnDefinition(name, type, isNullable));
        }

        return columns;
    }
}

/// <summary>
/// Composite schema extraction service that handles multiple database types
/// </summary>
public sealed class CompositeSchemaExtractionService : ISchemaExtractionService
{
    private readonly IReadOnlyList<ISchemaExtractionService> _services;

    public CompositeSchemaExtractionService(IEnumerable<ISchemaExtractionService> services)
    {
        _services = services?.ToList() ?? throw new ArgumentNullException(nameof(services));
    }

    public bool CanHandleFile(string filePath)
    {
        return _services.Any(service => service.CanHandleFile(filePath));
    }

    public async Task<DatabaseSchema> ExtractSchemaAsync(string filePath, CancellationToken cancellationToken = default)
    {
        var service = _services.FirstOrDefault(s => s.CanHandleFile(filePath));
        if (service == null)
            throw new NotSupportedException($"No schema extraction service available for file: {filePath}");

        return await service.ExtractSchemaAsync(filePath, cancellationToken);
    }

    public async Task<Dictionary<string, DatabaseSchema>> ExtractSchemasAsync(IEnumerable<string> filePaths, CancellationToken cancellationToken = default)
    {
        var results = new Dictionary<string, DatabaseSchema>();

        var tasks = _services.Select(async service =>
        {
            var supportedFiles = filePaths.Where(service.CanHandleFile);
            var serviceResults = await service.ExtractSchemasAsync(supportedFiles, cancellationToken);
            
            lock (results)
            {
                foreach (var kvp in serviceResults)
                {
                    results[kvp.Key] = kvp.Value;
                }
            }
        });

        await Task.WhenAll(tasks);
        return results;
    }

    public async Task<Dictionary<string, DatabaseSchema>> ExtractSchemasFromScanAsync(DataSourceScanResult scanResult, CancellationToken cancellationToken = default)
    {
        var allFiles = scanResult.Files.Select(f => f.FullPath);
        return await ExtractSchemasAsync(allFiles, cancellationToken);
    }
}