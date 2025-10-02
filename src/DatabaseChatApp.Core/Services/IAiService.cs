using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Core.Services.Interfaces;

public interface IAiService
{
    Task<string> GetChatResponseAsync(string message, string? provider = null, CancellationToken cancellationToken = default);


    Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default, string? enhancedContext = null);

    Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default);
}
