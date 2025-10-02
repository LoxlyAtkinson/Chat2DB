using DatabaseChatApp.Api.Contracts;

namespace DatabaseChatApp.Api.Services;

public interface ISampleQueryCatalog
{
    IReadOnlyList<SampleQueryDefinition> GetQueries();
}

public sealed class SampleQueryCatalog : ISampleQueryCatalog
{
    private static readonly SampleQueryDefinition[] Queries =
    [
        new(
            Id: "total-users",
            Title: "Total users",
            Prompt: "How many users are in the system?",
            Description: "Counts all users in the Users table.",
            Sql: "SELECT COUNT(*) AS TotalUsers FROM [Users];"
        ),
        new(
            Id: "recent-users",
            Title: "First five users",
            Prompt: "List the first five users with their email addresses.",
            Description: "Returns the first five users ordered by Id.",
            Sql: "SELECT TOP 5 [Id], [Name], [Email], [Age] FROM [Users] ORDER BY [Id];"
        ),
        new(
            Id: "average-age",
            Title: "Average age",
            Prompt: "What is the average age of users?",
            Description: "Calculates the average age excluding null values.",
            Sql: "SELECT AVG(CAST([Age] AS DECIMAL(10,2))) AS AverageAge FROM [Users] WHERE [Age] IS NOT NULL;"
        )
    ];

    public IReadOnlyList<SampleQueryDefinition> GetQueries() => Queries;
}
