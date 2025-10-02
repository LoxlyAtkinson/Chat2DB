using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;

namespace DatabaseChatApp.Api.Tests.TestDoubles;

internal sealed class FakeAiService : IAiService
{
    private const string DefaultSql = "SELECT Id, Name, Email, Age FROM dbo.Users ORDER BY Id";
    private const string DefaultExplanation = "Returned the list of users ordered by Id.";

    public Task<string> GetChatResponseAsync(string message, string? provider = null, CancellationToken cancellationToken = default)
        => Task.FromResult($"Echo: {message}");

    public Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default, string? enhancedContext = null)
        => Task.FromResult(DefaultSql);

    public Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
        => Task.FromResult(DefaultExplanation);

    public Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
        => Task.FromResult<IReadOnlyList<string>>(new[] { "List all users" });
}
