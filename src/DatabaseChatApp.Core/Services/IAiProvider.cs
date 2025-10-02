using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services.Interfaces;

public interface IAiProvider
{
    string Name { get; }

    Task<string> GetChatResponseAsync(string message, CancellationToken cancellationToken = default);

    Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, CancellationToken cancellationToken = default, string? enhancedContext = null);

    Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, CancellationToken cancellationToken = default);
}
