using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services;

/// <summary>
/// Interface for semantic data analysis providing deep insights into database schema and content.
/// Offers capabilities for PII detection, data type inference, pattern recognition, and relationship discovery.
/// </summary>
public interface ISemanticProfiler
{
    /// <summary>
    /// Analyzes a specific column to determine semantic type, data patterns, and quality metrics.
    /// Performs PII detection, pattern recognition, and statistical analysis on column data.
    /// </summary>
    /// <param name="connectionString">Database connection string</param>
    /// <param name="dbType">Type of database (SQLite, SQLServer, etc.)</param>
    /// <param name="tableName">Name of the table containing the column</param>
    /// <param name="columnName">Name of the column to analyze</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Detailed column profile with semantic analysis results</returns>
    Task<ColumnProfile> ProfileColumnAsync(string connectionString, DatabaseType dbType, string tableName, string columnName, CancellationToken cancellationToken);

    /// <summary>
    /// Analyzes an entire table including all columns, relationships, and business context.
    /// Provides comprehensive table-level insights including data quality assessment and recommendations.
    /// </summary>
    /// <param name="connectionString">Database connection string</param>
    /// <param name="dbType">Type of database (SQLite, SQLServer, etc.)</param>
    /// <param name="tableName">Name of the table to analyze</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Complete table profile with column analysis and metadata</returns>
    Task<TableProfile> ProfileTableAsync(string connectionString, DatabaseType dbType, string tableName, CancellationToken cancellationToken);

    /// <summary>
    /// Performs comprehensive database analysis including all tables, relationships, and business domain detection.
    /// Provides database-wide insights, quality assessment, and optimization recommendations.
    /// </summary>
    /// <param name="connectionString">Database connection string</param>
    /// <param name="dbType">Type of database (SQLite, SQLServer, etc.)</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>Complete database profile with semantic analysis and recommendations</returns>
    Task<DatabaseProfile> ProfileDatabaseAsync(string connectionString, DatabaseType dbType, CancellationToken cancellationToken);

    /// <summary>
    /// Detects and analyzes relationships between tables and columns using both explicit foreign keys
    /// and semantic similarity analysis. Discovers hidden relationships and validates existing ones.
    /// </summary>
    /// <param name="schema">Database schema information</param>
    /// <param name="connectionString">Database connection string</param>
    /// <param name="dbType">Type of database (SQLite, SQLServer, etc.)</param>
    /// <param name="cancellationToken">Cancellation token for operation cancellation</param>
    /// <returns>List of detected data relationships with confidence scores</returns>
    Task<List<DataRelationship>> DetectRelationshipsAsync(DatabaseSchema schema, string connectionString, DatabaseType dbType, CancellationToken cancellationToken);
}