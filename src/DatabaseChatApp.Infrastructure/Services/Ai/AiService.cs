using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace DatabaseChatApp.Infrastructure.Services.Ai;

public sealed class AiService : IAiService
{
    private readonly IOptionsMonitor<ChatOptions> _chatOptions;
    private readonly IReadOnlyDictionary<string, IAiProvider> _providers;

    public AiService(IOptionsMonitor<ChatOptions> chatOptions, IEnumerable<IAiProvider> providers)
    {
        _chatOptions = chatOptions;
        _providers = providers?.ToDictionary(provider => provider.Name, StringComparer.OrdinalIgnoreCase)
            ?? throw new ArgumentNullException(nameof(providers));
    }

    public Task<string> GetChatResponseAsync(string message, string? provider = null, CancellationToken cancellationToken = default)
        => ResolveProvider(provider).GetChatResponseAsync(message, cancellationToken);

    public Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default, string? enhancedContext = null)
        => ResolveProvider(provider).GenerateSqlAsync(naturalLanguageQuery, schema, cancellationToken, enhancedContext);

    public Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
        => ResolveProvider(provider).ExplainQueryAsync(userQuestion, sqlQuery, queryResult, schema, cancellationToken);

    public Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
        => ResolveProvider(provider).GetQuerySuggestionsAsync(schema, cancellationToken);

    private IAiProvider ResolveProvider(string? providerName)
    {
        var name = string.IsNullOrWhiteSpace(providerName)
            ? _chatOptions.CurrentValue.Provider
            : providerName;

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new InvalidOperationException("No AI provider is configured.");
        }

        if (_providers.TryGetValue(name, out var provider))
        {
            return provider;
        }

        throw new InvalidOperationException($"AI provider '{name}' is not registered.");
    }
}
