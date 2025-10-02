using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Data.SqlClient;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Api.Contracts;
using DatabaseChatApp.Api.Services;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class DatabaseController : ControllerBase
{
    private readonly IDatabaseService _databaseService;
    private readonly IConfiguration _configuration;
    private readonly ILogger<DatabaseController> _logger;
    private readonly ISampleQueryCatalog _sampleQueryCatalog;

    public DatabaseController(
        IDatabaseService databaseService,
        IConfiguration configuration,
        ILogger<DatabaseController> logger,
        ISampleQueryCatalog sampleQueryCatalog)
    {
        _databaseService = databaseService;
        _configuration = configuration;
        _logger = logger;
        _sampleQueryCatalog = sampleQueryCatalog;
    }

    [HttpGet("info")]
    public IActionResult GetDatabaseInfo()
    {
        try
        {
            var connectionString = _configuration.GetConnectionString("SqlServer");
            var databaseType = DatabaseType.SqlServer;
            
            // Extract database name from connection string if possible
            string? databaseName = null;
            if (!string.IsNullOrWhiteSpace(connectionString))
            {
                var builder = new SqlConnectionStringBuilder(connectionString);
                databaseName = builder.InitialCatalog;
            }
            
            return Ok(new
            {
                connectionString,
                provider = databaseType.ToString(),
                database = databaseName ?? "Unknown",
                isConfigured = !string.IsNullOrWhiteSpace(connectionString)
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve database info.");
            return Ok(new
            {
                connectionString = (string?)null,
                provider = "Unknown",
                database = "Unknown",
                isConfigured = false
            });
        }
    }

    [HttpPost("test-connection")]
    public async Task<IActionResult> TestConnection([FromBody] TestConnectionRequest request, CancellationToken cancellationToken)
    {
        var (connectionString, databaseType) = ResolveConnection(request?.ConnectionString, DatabaseType.SqlServer);

        try
        {
            var success = await _databaseService.TestConnectionAsync(connectionString, databaseType, cancellationToken).ConfigureAwait(false);
            return Ok(new { success });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to test database connection.");
            return StatusCode(500, new { success = false, message = ex.Message });
        }
    }

    [HttpPost("test-dbisam-connection")]
    public async Task<IActionResult> TestDbisamConnectionAsync([FromBody] TestConnectionRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.ConnectionString))
        {
            return BadRequest(new { success = false, message = "Connection string is required." });
        }

        try
        {
            var success = await _databaseService.TestConnectionAsync(
                request.ConnectionString,
                DatabaseType.Dbisam,
                cancellationToken).ConfigureAwait(false);

            if (success)
            {
                // Optionally, fetch schema preview to validate full connectivity
                var schema = await _databaseService.GetSchemaAsync(
                    request.ConnectionString,
                    DatabaseType.Dbisam,
                    cancellationToken).ConfigureAwait(false);

                return Ok(new
                {
                    success = true,
                    tableCount = schema.Tables.Count,
                    databaseName = schema.Name
                });
            }

            return Ok(new { success = false, message = "Connection test failed." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "DBISAM connection test failed.");
            return StatusCode(500, new { success = false, message = ex.Message });
        }
    }

    [HttpGet("schema")]
    public async Task<IActionResult> GetSchema(CancellationToken cancellationToken)
    {
        var (connectionString, databaseType) = ResolveConnection(null, DatabaseType.SqlServer);

        try
        {
            var schema = await _databaseService.GetSchemaAsync(connectionString, databaseType, cancellationToken).ConfigureAwait(false);
            return Ok(schema);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve database schema.");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("sample-queries")]
    public IActionResult GetSampleQueries()
    {
        var queries = _sampleQueryCatalog.GetQueries();
        return Ok(queries);
    }

    [HttpPost("sample-queries/run")]
    public async Task<IActionResult> RunSampleQueries([FromBody] RunSampleQueriesRequest request, CancellationToken cancellationToken)
    {
        var definitions = _sampleQueryCatalog.GetQueries();
        var idsToRun = (request?.Ids != null && request.Ids.Length > 0)
            ? new HashSet<string>(request.Ids, StringComparer.OrdinalIgnoreCase)
            : new HashSet<string>(definitions.Select(def => def.Id), StringComparer.OrdinalIgnoreCase);

        var selected = definitions.Where(definition => idsToRun.Contains(definition.Id)).ToArray();
        if (selected.Length == 0)
        {
            return BadRequest(new { message = "No matching sample queries were found for the supplied ids." });
        }

        var (connectionString, databaseType) = ResolveConnection(request?.ConnectionString, DatabaseType.SqlServer);

        var results = new List<SampleQueryExecutionResult>(selected.Length);
        foreach (var definition in selected)
        {
            try
            {
                var queryResult = await _databaseService.ExecuteQueryAsync(definition.Sql, connectionString, databaseType, cancellationToken).ConfigureAwait(false);

                IReadOnlyList<IReadOnlyList<object?>> rows = queryResult.Rows;
                if (definition.PreviewRowLimit > 0 && definition.PreviewRowLimit < queryResult.Rows.Count)
                {
                    rows = queryResult.Rows
                        .Take(definition.PreviewRowLimit)
                        .Select(row => (IReadOnlyList<object?>)row.ToArray())
                        .ToArray();
                }

                var limited = new QueryResult(queryResult.Columns, rows);
                results.Add(new SampleQueryExecutionResult(definition, limited));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to execute sample query {QueryId}", definition.Id);
                results.Add(new SampleQueryExecutionResult(definition, QueryResult.Empty, ex.Message));
            }
        }

        return Ok(results);
    }

    [HttpPost("query")]
    public async Task<IActionResult> ExecuteQuery([FromBody] ExecuteSqlRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.Query))
        {
            return BadRequest(new { message = "Query cannot be empty." });
        }

        var (connectionString, databaseType) = ResolveConnection(request.ConnectionString, DatabaseType.SqlServer);

        try
        {
            var result = await _databaseService.ExecuteQueryAsync(request.Query, connectionString, databaseType, cancellationToken).ConfigureAwait(false);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to execute query.");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    private (string connectionString, DatabaseType databaseType) ResolveConnection(string? overrideConnectionString, DatabaseType databaseType)
    {
        if (databaseType != DatabaseType.SqlServer)
        {
            throw new NotSupportedException($"Database provider '{databaseType}' is not supported in this environment.");
        }

        var connectionString = !string.IsNullOrWhiteSpace(overrideConnectionString)
            ? overrideConnectionString
            : _configuration.GetConnectionString("SqlServer");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("SQL Server connection string is not configured.");
        }

        return (connectionString, databaseType);
    }
}