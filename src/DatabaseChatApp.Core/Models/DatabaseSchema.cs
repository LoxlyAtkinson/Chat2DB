using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

/// <summary>
/// Model representing a complete database schema including tables, columns, and relationships.
/// </summary>
public class DatabaseSchema
{
    /// <summary>
    /// List of tables in the schema
    /// </summary>
    public List<TableSchema> Tables { get; set; } = new();

    /// <summary>
    /// Schema name or identifier
    /// </summary>
    public string Name { get; set; } = "";

    /// <summary>
    /// Database version or metadata
    /// </summary>
    public string Version { get; set; } = "";

    /// <summary>
    /// Type of database this schema represents
    /// </summary>
    public DatabaseType DatabaseType { get; set; } = DatabaseType.SqlServer;

    /// <summary>
    /// Additional schema-level metadata
    /// </summary>
    public Dictionary<string, object> Metadata { get; set; } = new();

    /// <summary>
    /// Default constructor
    /// </summary>
    public DatabaseSchema() { }

    /// <summary>
    /// Constructor with tables list
    /// </summary>
    /// <param name="tables">List of tables for this schema</param>
    public DatabaseSchema(List<TableSchema> tables)
    {
        Tables = tables ?? new List<TableSchema>();
    }

    public static readonly DatabaseSchema Empty = new();
}

/// <summary>
/// Model representing a database table schema.
/// </summary>
public class TableSchema
{
    /// <summary>
    /// Table name
    /// </summary>
    public string Name { get; set; } = "";

    /// <summary>
    /// Schema or namespace containing the table
    /// </summary>
    public string Schema { get; set; } = "";

    /// <summary>
    /// List of columns in the table
    /// </summary>
    public List<ColumnSchema> Columns { get; set; } = new();

    /// <summary>
    /// Primary key columns
    /// </summary>
    public List<string> PrimaryKeys { get; set; } = new();

    /// <summary>
    /// Foreign key relationships
    /// </summary>
    public List<ForeignKeyRelationship> ForeignKeys { get; set; } = new();

    /// <summary>
    /// Table-level constraints and indexes
    /// </summary>
    public List<string> Constraints { get; set; } = new();

    /// <summary>
    /// Additional table metadata
    /// </summary>
    public Dictionary<string, object> Metadata { get; set; } = new();
}

/// <summary>
/// Model representing a database column schema.
/// </summary>
public class ColumnSchema
{
    /// <summary>
    /// Column name
    /// </summary>
    public string Name { get; set; } = "";

    /// <summary>
    /// Data type of the column
    /// </summary>
    public string DataType { get; set; } = "";

    /// <summary>
    /// Whether the column allows null values
    /// </summary>
    public bool IsNullable { get; set; } = true;

    /// <summary>
    /// Whether the column is part of the primary key
    /// </summary>
    public bool IsPrimaryKey { get; set; } = false;

    /// <summary>
    /// Whether the column is a foreign key
    /// </summary>
    public bool IsForeignKey { get; set; } = false;

    /// <summary>
    /// Whether the column has an auto-increment or identity specification
    /// </summary>
    public bool IsAutoIncrement { get; set; } = false;

    /// <summary>
    /// Maximum length for string/character data types
    /// </summary>
    public int? MaxLength { get; set; }

    /// <summary>
    /// Precision for numeric data types
    /// </summary>
    public int? Precision { get; set; }

    /// <summary>
    /// Scale for decimal data types
    /// </summary>
    public int? Scale { get; set; }

    /// <summary>
    /// Default value for the column
    /// </summary>
    public string? DefaultValue { get; set; }

    /// <summary>
    /// Additional column metadata
    /// </summary>
    public Dictionary<string, object> Metadata { get; set; } = new();
}

/// <summary>
/// Model representing a foreign key relationship between tables.
/// </summary>
public class ForeignKeyRelationship
{
    /// <summary>
    /// Name of the foreign key constraint
    /// </summary>
    public string Name { get; set; } = "";

    /// <summary>
    /// Column name in the source table
    /// </summary>
    public string ColumnName { get; set; } = "";

    /// <summary>
    /// Referenced table name
    /// </summary>
    public string ReferencedTableName { get; set; } = "";

    /// <summary>
    /// Referenced column name in the target table
    /// </summary>
    public string ReferencedColumnName { get; set; } = "";

    /// <summary>
    /// Action to take on update (CASCADE, RESTRICT, etc.)
    /// </summary>
    public string OnUpdate { get; set; } = "";

    /// <summary>
    /// Action to take on delete (CASCADE, RESTRICT, etc.)
    /// </summary>
    public string OnDelete { get; set; } = "";
}
