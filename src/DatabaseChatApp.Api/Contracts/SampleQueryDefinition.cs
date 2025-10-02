namespace DatabaseChatApp.Api.Contracts;

public sealed record SampleQueryDefinition(
    string Id,
    string Title,
    string Prompt,
    string Description,
    string Sql,
    int PreviewRowLimit = 5
);

public sealed record RunSampleQueriesRequest(
    string? ConnectionString,
    string[]? Ids
);
