using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services.Interfaces;

public interface IDatabaseService
{
    Task<DatabaseSchema> GetSchemaAsync(string connectionString, DatabaseType type, CancellationToken cancellationToken = default);

    Task<QueryResult> ExecuteQueryAsync(string query, string connectionString, DatabaseType type, CancellationToken cancellationToken = default);

    Task<bool> TestConnectionAsync(string connectionString, DatabaseType type, CancellationToken cancellationToken = default);
}
