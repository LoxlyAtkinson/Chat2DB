using System;
using System.Linq;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

namespace DatabaseChatApp.Api.Tests;

public class ChatControllerTests : IClassFixture<SqlServerFixture>, IAsyncLifetime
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
    public async Task Chat_ReturnsResultsFromDatabase()
    {
        var payload = new
        {
            message = "List all users"
        };

        var response = await _client.PostAsJsonAsync("/api/chat", payload);
        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = document.RootElement;

        Assert.Equal("Returned the list of users ordered by Id.", root.GetProperty("reply").GetString());
        Assert.Equal("SELECT Id, Name, Email, Age FROM dbo.Users ORDER BY Id", root.GetProperty("sql").GetString());

        var columns = root.GetProperty("columns");
        Assert.True(columns.GetArrayLength() >= 4);
        Assert.Contains(columns.EnumerateArray(), c => string.Equals(c.GetString(), "Name", StringComparison.OrdinalIgnoreCase));

        var rows = root.GetProperty("rows");
        Assert.True(rows.GetArrayLength() >= 3);
    }
}

