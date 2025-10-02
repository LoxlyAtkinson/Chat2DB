using System;
using System.Linq;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

namespace DatabaseChatApp.Api.Tests;

public class DatabaseControllerTests : IClassFixture<SqlServerFixture>, IAsyncLifetime
{
    private readonly ApiWebApplicationFactory _factory = new();
    private HttpClient _client = default!;

    public Task InitializeAsync()
    {
        _client = _factory.CreateClient();
        return Task.CompletedTask;
    }

    public Task DisposeAsync()
    {
        _client.Dispose();
        _factory.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task Info_ReturnsProviderAndDatabase()
    {
        var response = await _client.GetAsync("/api/database/info");
        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = document.RootElement;

        Assert.Equal("SqlServer", root.GetProperty("provider").GetString());
        Assert.False(string.IsNullOrWhiteSpace(root.GetProperty("database").GetString()));
    }

    [Fact]
    public async Task Schema_IncludesUsersTable()
    {
        var response = await _client.GetAsync("/api/database/schema");
        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var tables = document.RootElement.GetProperty("tables");
        Assert.True(tables.GetArrayLength() > 0);

        var hasUsers = tables.EnumerateArray().Any(table =>
            string.Equals(table.GetProperty("name").GetString(), "Users", StringComparison.OrdinalIgnoreCase));

        Assert.True(hasUsers, "Expected Users table to exist in schema response.");
    }

    [Fact]
    public async Task Query_ReturnsRows()
    {
        var payload = new
        {
            query = "SELECT TOP 1 Name FROM dbo.Users ORDER BY Id"
        };

        var response = await _client.PostAsJsonAsync("/api/database/query", payload);
        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var columns = document.RootElement.GetProperty("columns");
        Assert.Contains(columns.EnumerateArray(), c => string.Equals(c.GetString(), "Name", StringComparison.OrdinalIgnoreCase));

        var rows = document.RootElement.GetProperty("rows");
        Assert.True(rows.GetArrayLength() >= 1);
        var firstRow = rows[0];
        Assert.Equal("John Doe", firstRow[0].GetString());
    }
}

