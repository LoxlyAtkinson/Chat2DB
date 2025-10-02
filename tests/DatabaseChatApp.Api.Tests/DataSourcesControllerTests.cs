using System;
using System.IO;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

namespace DatabaseChatApp.Api.Tests;

public class DataSourcesControllerTests : IAsyncLifetime
{
    private readonly ApiWebApplicationFactory _factory = new();
    private HttpClient _client = default!;
    private readonly string _tempDirectory = Path.Combine(Path.GetTempPath(), $"chatdbapp_scan_{Guid.NewGuid():N}");

    public async Task InitializeAsync()
    {
        Directory.CreateDirectory(_tempDirectory);
        await File.WriteAllTextAsync(Path.Combine(_tempDirectory, "users.csv"), "id,name\n1,Alice");
        await File.WriteAllTextAsync(Path.Combine(_tempDirectory, "notes.txt"), "Sample note");
        _client = _factory.CreateClient();
    }

    public Task DisposeAsync()
    {
        try
        {
            if (Directory.Exists(_tempDirectory))
            {
                Directory.Delete(_tempDirectory, true);
            }
        }
        catch
        {
            // ignored
        }

        _client.Dispose();
        _factory.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task Scan_ReturnsFiles()
    {
        var payload = new { RootPath = _tempDirectory };
        var response = await _client.PostAsJsonAsync("/api/datasources/scan", payload);
        response.EnsureSuccessStatusCode();

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = document.RootElement;
        Assert.True(root.GetProperty("FileCount").GetInt32() >= 2);

        var files = root.GetProperty("Files");
        Assert.Contains(files.EnumerateArray(), f => string.Equals(f.GetProperty("Extension").GetString(), ".csv", StringComparison.OrdinalIgnoreCase));
    }
}
