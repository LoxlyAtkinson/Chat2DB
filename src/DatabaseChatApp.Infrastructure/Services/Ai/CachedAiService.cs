using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.Ai;

/// <summary>
/// Cached wrapper around AI service for immediate response to common queries
/// </summary>
public sealed class CachedAiService : IAiService
{
    private readonly IAiService _innerService;
    private readonly ILogger<CachedAiService> _logger;
    private readonly ConcurrentDictionary<string, CachedResponse> _cache = new();
    
    // Pre-cached responses for immediate user feedback
    private readonly Dictionary<string, string> _quickResponses = new(StringComparer.OrdinalIgnoreCase)
    {
        ["hello"] = "Hello! I'm your database assistant. I can help you query databases using natural language. Try asking me to 'show all users' or 'count products'.",
        ["hi"] = "Hi there! I can help you interact with your databases using natural language. What would you like to know about your data?",
        ["what can you do"] = "I can help you:\n• Query databases with natural language\n• Generate SQL from your questions\n• Explain query results\n• Analyze database schemas\n\nTry asking me something like 'show me all customers' or 'what tables do I have?'",
        ["help"] = "I'm here to help you query databases easily! Here are some example questions:\n• 'Show me all users'\n• 'Count the products'\n• 'What are my top customers?'\n• 'List all tables'\n\nJust ask in plain English and I'll generate the SQL for you!",
        ["show me all users"] = "SELECT [Username], [Email] FROM [Users]",
        ["list all users"] = "SELECT [Username], [Email] FROM [Users]",
        ["count users"] = "SELECT COUNT(*) FROM [Users]",
        ["show tables"] = "SELECT name FROM sqlite_master WHERE type='table'",
        ["list tables"] = "SELECT name FROM sqlite_master WHERE type='table'",
        ["what tables do i have"] = "SELECT name FROM sqlite_master WHERE type='table'"
    };

    public CachedAiService(IAiService innerService, ILogger<CachedAiService> logger)
    {
        _innerService = innerService;
        _logger = logger;
    }

    public Task<string> GetChatResponseAsync(string message, string? provider = null, CancellationToken cancellationToken = default)
    {
        // Check for quick responses first
        var normalizedMessage = message.Trim().ToLowerInvariant();
        if (_quickResponses.TryGetValue(normalizedMessage, out var quickResponse))
        {
            _logger.LogInformation("Served quick response for: {Message}", message);
            return Task.FromResult(quickResponse);
        }

        // Check cache
        var cacheKey = $"chat:{normalizedMessage}:{provider}";
        if (_cache.TryGetValue(cacheKey, out var cached) && !cached.IsExpired)
        {
            _logger.LogInformation("Served cached response for: {Message}", message);
            return Task.FromResult(cached.Response);
        }

        // Fallback to actual AI service
        return GetAndCacheResponse(cacheKey, () => _innerService.GetChatResponseAsync(message, provider, cancellationToken));
    }

    public Task<string> GenerateSqlAsync(string naturalLanguageQuery, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default, string? enhancedContext = null)
    {
        // Check for quick SQL responses
        var normalizedQuery = naturalLanguageQuery.Trim().ToLowerInvariant();
        if (_quickResponses.TryGetValue(normalizedQuery, out var quickSql))
        {
            _logger.LogInformation("Served quick SQL for: {Query}", naturalLanguageQuery);
            return Task.FromResult(quickSql);
        }

        // Check cache including schema hash for uniqueness
        var schemaHash = schema.GetHashCode().ToString();
        var cacheKey = $"sql:{normalizedQuery}:{schemaHash}:{provider}";
        if (_cache.TryGetValue(cacheKey, out var cached) && !cached.IsExpired)
        {
            _logger.LogInformation("Served cached SQL for: {Query}", naturalLanguageQuery);
            return Task.FromResult(cached.Response);
        }

        // Fallback to actual AI service
        return GetAndCacheResponse(cacheKey, () => _innerService.GenerateSqlAsync(naturalLanguageQuery, schema, provider, cancellationToken, enhancedContext));
    }

    public Task<string> ExplainQueryAsync(string userQuestion, string sqlQuery, QueryResult queryResult, DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
    {
        var cacheKey = $"explain:{userQuestion.GetHashCode()}:{sqlQuery.GetHashCode()}:{queryResult.GetHashCode()}:{schema.GetHashCode()}:{provider}";
        if (_cache.TryGetValue(cacheKey, out var cached) && !cached.IsExpired)
        {
            _logger.LogInformation("Served cached explanation for query");
            return Task.FromResult(cached.Response);
        }

        return GetAndCacheResponse(cacheKey, () => _innerService.ExplainQueryAsync(userQuestion, sqlQuery, queryResult, schema, provider, cancellationToken));
    }

    public Task<IReadOnlyList<string>> GetQuerySuggestionsAsync(DatabaseSchema schema, string? provider = null, CancellationToken cancellationToken = default)
    {
        return _innerService.GetQuerySuggestionsAsync(schema, provider, cancellationToken);
    }

    private async Task<string> GetAndCacheResponse(string cacheKey, Func<Task<string>> getResponse)
    {
        try
        {
            var response = await getResponse();
            _cache[cacheKey] = new CachedResponse(response, DateTime.UtcNow.AddMinutes(30));
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI service call failed for cache key: {CacheKey}", cacheKey);
            throw;
        }
    }

    private sealed record CachedResponse(string Response, DateTime ExpiresAt)
    {
        public bool IsExpired => DateTime.UtcNow > ExpiresAt;
    }
}