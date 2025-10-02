using System;
using System.Collections.Generic;
using System.Data.Odbc;
using System.Data.SQLite;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using Npgsql;
using MySqlConnector;

namespace DatabaseChatApp.Infrastructure.Services.Database;

public sealed class DatabaseService : IDatabaseService
{
    private readonly ILogger<DatabaseService> _logger;

    public DatabaseService(ILogger<DatabaseService> logger)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public Task<DatabaseSchema> GetSchemaAsync(string connectionString, DatabaseType type, CancellationToken cancellationToken = default) =>
        type switch
        {
            DatabaseType.SqlServer => GetSqlServerSchemaAsync(connectionString, cancellationToken),
            DatabaseType.PostgreSql => GetPostgreSqlSchemaAsync(connectionString, cancellationToken),
            DatabaseType.MySql => GetMySqlSchemaAsync(connectionString, cancellationToken),
            DatabaseType.SQLite => GetSQLiteSchemaAsync(connectionString, cancellationToken),
            DatabaseType.Dbisam => GetDbisamSchemaAsync(connectionString, cancellationToken),
            _ => throw new NotSupportedException($"Database provider '{type}' is not supported yet.")
        };

    public Task<QueryResult> ExecuteQueryAsync(string query, string connectionString, DatabaseType type, CancellationToken cancellationToken = default) =>
        type switch
        {
            DatabaseType.SqlServer => ExecuteSqlServerQueryAsync(query, connectionString, cancellationToken),
            DatabaseType.PostgreSql => ExecutePostgreSqlQueryAsync(query, connectionString, cancellationToken),
            DatabaseType.MySql => ExecuteMySqlQueryAsync(query, connectionString, cancellationToken),
            DatabaseType.SQLite => ExecuteSQLiteQueryAsync(query, connectionString, cancellationToken),
            DatabaseType.Dbisam => ExecuteDbisamQueryAsync(query, connectionString, cancellationToken),
            _ => throw new NotSupportedException($"Database provider '{type}' is not supported yet.")
        };

    public async Task<bool> TestConnectionAsync(string connectionString, DatabaseType type, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        try
        {
            switch (type)
            {
                case DatabaseType.SqlServer:
                    await using (var connection = new SqlConnection(connectionString))
                    {
                        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
                    }
                    return true;

                case DatabaseType.PostgreSql:
                    await using (var connection = new NpgsqlConnection(connectionString))
                    {
                        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
                    }
                    return true;

                case DatabaseType.MySql:
                    await using (var connection = new MySqlConnection(connectionString))
                    {
                        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
                    }
                    return true;

                case DatabaseType.SQLite:
                    using (var connection = new SQLiteConnection(connectionString))
                    {
                        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);
                    }
                    return true;

                case DatabaseType.Dbisam:
                    try
                    {
                        // Validate connection string format
                        var lower = connectionString.ToLowerInvariant();
                        if (!lower.Contains("driver=") && !lower.Contains("dsn="))
                        {
                            _logger.LogWarning("DBISAM connection string missing Driver= or DSN= parameter");
                        }

                        using var connection = new OdbcConnection(connectionString);
                        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

                        // Optionally retrieve driver version for diagnostics
                        try
                        {
                            var serverVersion = connection.ServerVersion;
                            _logger.LogDebug("DBISAM connection successful. Driver version: {Version}", serverVersion);
                        }
                        catch
                        {
                            // Driver version not available, continue
                        }

                        return true;
                    }
                    catch (OdbcException ex)
                    {
                        var errorResult = OdbcErrorHandler.AnalyzeException(ex);
                        _logger.LogWarning(ex, "DBISAM connection test failed: {Category} - {Message}",
                            errorResult.Category, errorResult.UserMessage);
                        return false;
                    }

                default:
                    throw new NotSupportedException($"Database provider '{type}' is not supported yet.");
            }
        }
        catch
        {
            return false;
        }
    }

    private static async Task<DatabaseSchema> GetSqlServerSchemaAsync(string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        const string tablesSql = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME";
        const string columnsSql = "SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS ORDER BY TABLE_NAME, ORDINAL_POSITION";

        var tableNames = new List<string>();
        var columnLookup = new Dictionary<string, List<ColumnDefinition>>(StringComparer.OrdinalIgnoreCase);

        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        await using (var tableCommand = new SqlCommand(tablesSql, connection))
        await using (var reader = await tableCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                tableNames.Add(tableName);
                columnLookup[tableName] = new List<ColumnDefinition>();
            }
        }

        await using (var columnCommand = new SqlCommand(columnsSql, connection))
        await using (var reader = await columnCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                if (!columnLookup.TryGetValue(tableName, out var columns))
                {
                    columns = new List<ColumnDefinition>();
                    columnLookup[tableName] = columns;
                }

                var columnName = reader.GetString(1);
                var dataType = reader.GetString(2);
                var isNullable = string.Equals(reader.GetString(3), "YES", StringComparison.OrdinalIgnoreCase);

                columns.Add(new ColumnDefinition(columnName, dataType, isNullable));
            }
        }

        var tableDefinitions = new List<TableDefinition>(tableNames.Count);
        foreach (var tableName in tableNames)
        {
            columnLookup.TryGetValue(tableName, out var columns);
            IReadOnlyList<ColumnDefinition> resolvedColumns = columns is null
                ? Array.Empty<ColumnDefinition>()
                : columns.AsReadOnly();

            tableDefinitions.Add(new TableDefinition(tableName, resolvedColumns));
        }

        // TODO: Convert TableDefinition to TableSchema
        return new DatabaseSchema();
    }

    private static async Task<QueryResult> ExecuteSqlServerQueryAsync(string query, string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            throw new ArgumentException("Query cannot be null or empty.", nameof(query));
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        await using var command = new SqlCommand(query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var columnCount = reader.FieldCount;
        if (columnCount == 0)
        {
            return QueryResult.Empty;
        }

        var columns = new string[columnCount];
        for (var i = 0; i < columnCount; i++)
        {
            columns[i] = reader.GetName(i);
        }

        var rows = new List<IReadOnlyList<object?>>();
        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            var values = new object?[columnCount];
            reader.GetValues(values);
            rows.Add(values);
        }

        return new QueryResult(columns, rows);
    }

    private async Task<DatabaseSchema> GetDbisamSchemaAsync(string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        var tableDefinitions = new List<TableDefinition>();

        using var connection = new OdbcConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        // Get table names using ODBC metadata
        var tablesDataTable = connection.GetSchema("Tables");
        var tableNames = new List<string>();

        foreach (var row in tablesDataTable.Rows.Cast<System.Data.DataRow>())
        {
            var tableName = row["TABLE_NAME"]?.ToString();
            var tableType = row["TABLE_TYPE"]?.ToString();
            
            if (!string.IsNullOrEmpty(tableName) && 
                (string.IsNullOrEmpty(tableType) || tableType.Equals("TABLE", StringComparison.OrdinalIgnoreCase)))
            {
                tableNames.Add(tableName);
            }
        }

        // Get column information for each table
        foreach (var tableName in tableNames)
        {
            var columns = new List<ColumnDefinition>();

            try
            {
                var columnsDataTable = connection.GetSchema("Columns", new[] { null, null, tableName, null });

                foreach (var row in columnsDataTable.Rows.Cast<System.Data.DataRow>())
                {
                    var columnName = row["COLUMN_NAME"]?.ToString() ?? "Unknown";
                    var dataType = row["TYPE_NAME"]?.ToString() ?? "Unknown";
                    var isNullableValue = row["IS_NULLABLE"]?.ToString();
                    var isNullable = string.Equals(isNullableValue, "YES", StringComparison.OrdinalIgnoreCase);

                    columns.Add(new ColumnDefinition(columnName, dataType, isNullable));
                }
            }
            catch (OdbcException ex)
            {
                var errorResult = OdbcErrorHandler.AnalyzeException(ex);
                _logger.LogWarning(ex, "ODBC error during schema extraction for table {Table}: {Category} - {Message}",
                    tableName, errorResult.Category, errorResult.UserMessage);
                // If we can't get column info, create table with unknown structure
                columns.Add(new ColumnDefinition("Unknown", "Unknown", true));
            }

            tableDefinitions.Add(new TableDefinition(tableName, columns.AsReadOnly()));
        }

        // Convert TableDefinition to TableSchema
        var tableSchemas = new List<TableSchema>();

        foreach (var tableDef in tableDefinitions)
        {
            var tableSchema = new TableSchema
            {
                Name = tableDef.Name,
                Schema = string.Empty, // DBISAM doesn't use schemas
                Columns = new List<ColumnSchema>()
            };

            // Convert columns
            foreach (var columnDef in tableDef.Columns)
            {
                var columnSchema = new ColumnSchema
                {
                    Name = columnDef.Name,
                    DataType = columnDef.DataType,
                    IsNullable = columnDef.IsNullable,
                    IsPrimaryKey = false, // Will be updated if we find PK info
                    IsForeignKey = false,
                    IsAutoIncrement = false
                };
                tableSchema.Columns.Add(columnSchema);
            }

            // Try to extract primary key information (best effort)
            try
            {
                var indexesDataTable = connection.GetSchema("Indexes", new[] { null, null, tableDef.Name, null });

                foreach (var row in indexesDataTable.Rows.Cast<System.Data.DataRow>())
                {
                    var indexName = row["INDEX_NAME"]?.ToString() ?? "";
                    var columnName = row["COLUMN_NAME"]?.ToString() ?? "";
                    var isPrimaryKey = row["PRIMARY_KEY"] != null &&
                                      Convert.ToBoolean(row["PRIMARY_KEY"]);

                    // Check if this is a primary key index
                    if (isPrimaryKey || indexName.Contains("PRIMARY", StringComparison.OrdinalIgnoreCase))
                    {
                        var column = tableSchema.Columns.FirstOrDefault(c => c.Name == columnName);
                        if (column != null)
                        {
                            column.IsPrimaryKey = true;
                            if (!tableSchema.PrimaryKeys.Contains(columnName))
                            {
                                tableSchema.PrimaryKeys.Add(columnName);
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Unable to extract index/primary key information for table {Table}. DBISAM ODBC driver may not support index metadata.", tableDef.Name);
            }

            // Try to extract foreign key information (best effort)
            try
            {
                var foreignKeysDataTable = connection.GetSchema("ForeignKeys", new[] { null, null, tableDef.Name, null });

                foreach (var row in foreignKeysDataTable.Rows.Cast<System.Data.DataRow>())
                {
                    var fkName = row["FK_NAME"]?.ToString() ?? "";
                    var columnName = row["FKCOLUMN_NAME"]?.ToString() ?? "";
                    var refTable = row["PKTABLE_NAME"]?.ToString() ?? "";
                    var refColumn = row["PKCOLUMN_NAME"]?.ToString() ?? "";

                    var foreignKey = new ForeignKeyRelationship
                    {
                        Name = fkName,
                        ColumnName = columnName,
                        ReferencedTableName = refTable,
                        ReferencedColumnName = refColumn,
                        OnUpdate = row["UPDATE_RULE"]?.ToString() ?? "",
                        OnDelete = row["DELETE_RULE"]?.ToString() ?? ""
                    };

                    tableSchema.ForeignKeys.Add(foreignKey);

                    // Mark column as foreign key
                    var column = tableSchema.Columns.FirstOrDefault(c => c.Name == columnName);
                    if (column != null)
                    {
                        column.IsForeignKey = true;
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Unable to extract foreign key information for table {Table}. DBISAM ODBC driver may not support foreign key metadata.", tableDef.Name);
            }

            tableSchemas.Add(tableSchema);
        }

        // Build and return DatabaseSchema
        var databaseName = ExtractDatabaseNameFromConnectionString(connectionString);

        return new DatabaseSchema
        {
            Tables = tableSchemas,
            Name = databaseName,
            DatabaseType = DatabaseType.Dbisam,
            Version = string.Empty // DBISAM doesn't expose version via ODBC
        };
    }

    private static string ExtractDatabaseNameFromConnectionString(string connectionString)
    {
        try
        {
            var parts = connectionString.Split(';', StringSplitOptions.RemoveEmptyEntries);
            foreach (var part in parts)
            {
                var trimmed = part.Trim();
                if (trimmed.StartsWith("Database=", StringComparison.OrdinalIgnoreCase))
                {
                    var value = trimmed.Substring("Database=".Length);
                    // Extract just the folder name from path
                    return System.IO.Path.GetFileName(value.TrimEnd('\\', '/')) ?? "DBISAM Database";
                }
            }
        }
        catch
        {
            // Ignore extraction errors
        }

        return "DBISAM Database";
    }

    private async Task<QueryResult> ExecuteDbisamQueryAsync(string query, string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            throw new ArgumentException("Query cannot be null or empty.", nameof(query));
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        try
        {
            using var connection = new OdbcConnection(connectionString);
            await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

            using var command = new OdbcCommand(query, connection);
            using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

            var columnCount = reader.FieldCount;
            if (columnCount == 0)
            {
                return QueryResult.Empty;
            }

            var columns = new string[columnCount];
            for (var i = 0; i < columnCount; i++)
            {
                columns[i] = reader.GetName(i);
            }

            var rows = new List<IReadOnlyList<object?>>();
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var values = new object?[columnCount];
                reader.GetValues(values);
                rows.Add(values);
            }

            return new QueryResult(columns, rows);
        }
        catch (OdbcException ex)
        {
            var errorResult = OdbcErrorHandler.AnalyzeException(ex);
            _logger.LogError(ex, "DBISAM query execution failed: {Category} - {Message}. Query: {Query}",
                errorResult.Category, errorResult.UserMessage, query);
            throw new InvalidOperationException(errorResult.UserMessage, ex);
        }
    }

    private static async Task<DatabaseSchema> GetPostgreSqlSchemaAsync(string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        const string tablesSql = @"
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE' 
            ORDER BY table_name";

        const string columnsSql = @"
            SELECT table_name, column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            ORDER BY table_name, ordinal_position";

        var tableNames = new List<string>();
        var columnLookup = new Dictionary<string, List<ColumnDefinition>>(StringComparer.OrdinalIgnoreCase);

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        // Get table names
        await using (var tableCommand = new NpgsqlCommand(tablesSql, connection))
        await using (var reader = await tableCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                tableNames.Add(tableName);
                columnLookup[tableName] = new List<ColumnDefinition>();
            }
        }

        // Get column definitions
        await using (var columnCommand = new NpgsqlCommand(columnsSql, connection))
        await using (var reader = await columnCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                if (!columnLookup.TryGetValue(tableName, out var columns))
                {
                    columns = new List<ColumnDefinition>();
                    columnLookup[tableName] = columns;
                }

                var columnName = reader.GetString(1);
                var dataType = reader.GetString(2);
                var isNullable = string.Equals(reader.GetString(3), "YES", StringComparison.OrdinalIgnoreCase);

                columns.Add(new ColumnDefinition(columnName, dataType, isNullable));
            }
        }

        var tableDefinitions = new List<TableDefinition>(tableNames.Count);
        foreach (var tableName in tableNames)
        {
            columnLookup.TryGetValue(tableName, out var columns);
            IReadOnlyList<ColumnDefinition> resolvedColumns = columns is null
                ? Array.Empty<ColumnDefinition>()
                : columns.AsReadOnly();

            tableDefinitions.Add(new TableDefinition(tableName, resolvedColumns));
        }

        // TODO: Convert TableDefinition to TableSchema
        return new DatabaseSchema();
    }

    private static async Task<QueryResult> ExecutePostgreSqlQueryAsync(string query, string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            throw new ArgumentException("Query cannot be null or empty.", nameof(query));
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        await using var command = new NpgsqlCommand(query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var columnCount = reader.FieldCount;
        if (columnCount == 0)
        {
            return QueryResult.Empty;
        }

        var columns = new string[columnCount];
        for (var i = 0; i < columnCount; i++)
        {
            columns[i] = reader.GetName(i);
        }

        var rows = new List<IReadOnlyList<object?>>();
        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            var values = new object?[columnCount];
            reader.GetValues(values);
            rows.Add(values);
        }

        return new QueryResult(columns, rows);
    }

    private static async Task<DatabaseSchema> GetMySqlSchemaAsync(string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        const string tablesSql = @"
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' 
            ORDER BY TABLE_NAME";

        const string columnsSql = @"
            SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, IS_NULLABLE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            ORDER BY TABLE_NAME, ORDINAL_POSITION";

        var tableNames = new List<string>();
        var columnLookup = new Dictionary<string, List<ColumnDefinition>>(StringComparer.OrdinalIgnoreCase);

        await using var connection = new MySqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        // Get table names
        await using (var tableCommand = new MySqlCommand(tablesSql, connection))
        await using (var reader = await tableCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                tableNames.Add(tableName);
                columnLookup[tableName] = new List<ColumnDefinition>();
            }
        }

        // Get column definitions
        await using (var columnCommand = new MySqlCommand(columnsSql, connection))
        await using (var reader = await columnCommand.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false))
        {
            while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
            {
                var tableName = reader.GetString(0);
                if (!columnLookup.TryGetValue(tableName, out var columns))
                {
                    columns = new List<ColumnDefinition>();
                    columnLookup[tableName] = columns;
                }

                var columnName = reader.GetString(1);
                var dataType = reader.GetString(2);
                var isNullable = string.Equals(reader.GetString(3), "YES", StringComparison.OrdinalIgnoreCase);

                columns.Add(new ColumnDefinition(columnName, dataType, isNullable));
            }
        }

        var tableDefinitions = new List<TableDefinition>(tableNames.Count);
        foreach (var tableName in tableNames)
        {
            columnLookup.TryGetValue(tableName, out var columns);
            IReadOnlyList<ColumnDefinition> resolvedColumns = columns is null
                ? Array.Empty<ColumnDefinition>()
                : columns.AsReadOnly();

            tableDefinitions.Add(new TableDefinition(tableName, resolvedColumns));
        }

        // TODO: Convert TableDefinition to TableSchema
        return new DatabaseSchema();
    }

    private static async Task<QueryResult> ExecuteMySqlQueryAsync(string query, string connectionString, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            throw new ArgumentException("Query cannot be null or empty.", nameof(query));
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new ArgumentException("Connection string cannot be null or empty.", nameof(connectionString));
        }

        await using var connection = new MySqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        await using var command = new MySqlCommand(query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var columnCount = reader.FieldCount;
        if (columnCount == 0)
        {
            return QueryResult.Empty;
        }

        var columns = new string[columnCount];
        for (var i = 0; i < columnCount; i++)
        {
            columns[i] = reader.GetName(i);
        }

        var rows = new List<IReadOnlyList<object?>>();
        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            var values = new object?[columnCount];
            reader.GetValues(values);
            rows.Add(values);
        }

        return new QueryResult(columns, rows);
    }

    private static async Task<DatabaseSchema> GetSQLiteSchemaAsync(string connectionString, CancellationToken cancellationToken)
    {
        await using var connection = new SQLiteConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        const string query = @"
            SELECT name 
            FROM sqlite_master 
            WHERE type = 'table' 
            AND name NOT LIKE 'sqlite_%'
            ORDER BY name";

        await using var command = new SQLiteCommand(query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var tables = new List<TableDefinition>();
        var tableNames = new List<string>();

        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            tableNames.Add(reader.GetString(0));
        }

        foreach (var tableName in tableNames)
        {
            var columns = await GetSQLiteTableColumnsAsync(connection, tableName, cancellationToken).ConfigureAwait(false);
            tables.Add(new TableDefinition(tableName, columns));
        }

        // TODO: Convert TableDefinition to TableSchema
        return new DatabaseSchema();
    }

    private static async Task<IReadOnlyList<ColumnDefinition>> GetSQLiteTableColumnsAsync(SQLiteConnection connection, string tableName, CancellationToken cancellationToken)
    {
        var pragmaQuery = $"PRAGMA table_info([{tableName}])";
        await using var command = new SQLiteCommand(pragmaQuery, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var columns = new List<ColumnDefinition>();
        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            var name = reader.GetString(1); // "name" column
            var type = reader.GetString(2); // "type" column  
            var notNull = reader.GetBoolean(3); // "notnull" column
            var isNullable = !notNull;

            columns.Add(new ColumnDefinition(name, type, isNullable));
        }

        return columns;
    }

    private static async Task<QueryResult> ExecuteSQLiteQueryAsync(string query, string connectionString, CancellationToken cancellationToken)
    {
        await using var connection = new SQLiteConnection(connectionString);
        await connection.OpenAsync(cancellationToken).ConfigureAwait(false);

        await using var command = new SQLiteCommand(query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken).ConfigureAwait(false);

        var columnCount = reader.FieldCount;
        if (columnCount == 0)
        {
            return QueryResult.Empty;
        }

        var columns = new string[columnCount];
        for (var i = 0; i < columnCount; i++)
        {
            columns[i] = reader.GetName(i);
        }

        var rows = new List<IReadOnlyList<object?>>();
        while (await reader.ReadAsync(cancellationToken).ConfigureAwait(false))
        {
            var values = new object?[columnCount];
            reader.GetValues(values);
            rows.Add(values);
        }

        return new QueryResult(columns, rows);
    }
}