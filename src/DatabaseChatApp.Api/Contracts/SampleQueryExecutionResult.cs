using DatabaseChatApp.Core.Models;

namespace DatabaseChatApp.Api.Contracts;

public sealed record SampleQueryExecutionResult(
    SampleQueryDefinition Query,
    QueryResult Result,
    string? ErrorMessage = null
);
