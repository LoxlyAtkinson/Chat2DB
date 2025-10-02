using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services.Interfaces;
using DatabaseChatApp.Infrastructure.Services.Database;
using System.Data.Odbc;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SettingsController : ControllerBase
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<SettingsController> _logger;
    private readonly IDatabaseService _databaseService;

    public SettingsController(
        IConfiguration configuration,
        ILogger<SettingsController> logger,
        IDatabaseService databaseService)
    {
        _configuration = configuration;
        _logger = logger;
        _databaseService = databaseService;
    }

    public sealed class AiProviderSettingsDto
    {
        public string? Provider { get; init; } // "Ollama", "OpenAI", "Azure"
        public OllamaSettingsDto? Ollama { get; init; }
        public OpenAiSettingsDto? OpenAI { get; init; }
        public AzureSettingsDto? Azure { get; init; }
    }

    public sealed class OllamaSettingsDto
    {
        public string? BaseUrl { get; init; }
        public string? Model { get; init; }
    }

    public sealed class OpenAiSettingsDto
    {
        public string? ApiKey { get; init; }
        public string? Model { get; init; }
    }

    public sealed class AzureSettingsDto
    {
        public string? ApiKey { get; init; }
        public string? Endpoint { get; init; }
        public string? Model { get; init; }
    }

    [HttpGet("ai-providers")]
    public IActionResult GetAiProviderSettings()
    {
        try
        {
            var settings = new AiProviderSettingsDto
            {
                Provider = _configuration["Chat:Provider"],
                Ollama = new OllamaSettingsDto
                {
                    BaseUrl = _configuration["Ollama:BaseUrl"],
                    Model = _configuration["Ollama:Model"]
                },
                OpenAI = new OpenAiSettingsDto
                {
                    ApiKey = _configuration["OpenAI:ApiKey"],
                    Model = _configuration["OpenAI:Model"]
                },
                Azure = new AzureSettingsDto
                {
                    ApiKey = _configuration["Azure:ApiKey"],
                    Endpoint = _configuration["Azure:Endpoint"],
                    Model = _configuration["Azure:Model"]
                }
            };

            return Ok(settings);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get AI provider settings");
            return StatusCode(500, new { message = "Failed to get AI provider settings" });
        }
    }

    [HttpPost("ai-providers")]
    public async Task<IActionResult> SaveAiProviderSettings([FromBody] AiProviderSettingsDto settings, CancellationToken cancellationToken)
    {
        try
        {
            // For now, we'll update the in-memory configuration
            // In a production app, you'd want to persist these to a database or configuration file
            
            if (!string.IsNullOrWhiteSpace(settings.Provider))
            {
                _configuration["Chat:Provider"] = settings.Provider;
            }

            if (settings.Ollama != null)
            {
                if (!string.IsNullOrWhiteSpace(settings.Ollama.BaseUrl))
                    _configuration["Ollama:BaseUrl"] = settings.Ollama.BaseUrl;
                if (!string.IsNullOrWhiteSpace(settings.Ollama.Model))
                    _configuration["Ollama:Model"] = settings.Ollama.Model;
            }

            if (settings.OpenAI != null)
            {
                if (!string.IsNullOrWhiteSpace(settings.OpenAI.ApiKey))
                    _configuration["OpenAI:ApiKey"] = settings.OpenAI.ApiKey;
                if (!string.IsNullOrWhiteSpace(settings.OpenAI.Model))
                    _configuration["OpenAI:Model"] = settings.OpenAI.Model;
            }

            if (settings.Azure != null)
            {
                if (!string.IsNullOrWhiteSpace(settings.Azure.ApiKey))
                    _configuration["Azure:ApiKey"] = settings.Azure.ApiKey;
                if (!string.IsNullOrWhiteSpace(settings.Azure.Endpoint))
                    _configuration["Azure:Endpoint"] = settings.Azure.Endpoint;
                if (!string.IsNullOrWhiteSpace(settings.Azure.Model))
                    _configuration["Azure:Model"] = settings.Azure.Model;
            }

            _logger.LogInformation("AI provider settings updated successfully");
            return Ok(new { message = "Settings saved successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to save AI provider settings");
            return StatusCode(500, new { message = "Failed to save settings" });
        }
    }

    [HttpPost("test-ollama")]
    public async Task<IActionResult> TestOllamaConnection([FromBody] OllamaSettingsDto settings, CancellationToken cancellationToken)
    {
        try
        {
            var baseUrl = settings.BaseUrl ?? "http://localhost:11434";

            using var httpClient = new HttpClient();
            httpClient.Timeout = TimeSpan.FromSeconds(10);

            var response = await httpClient.GetAsync($"{baseUrl}/api/tags", cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                return Ok(new {
                    status = "connected",
                    message = "Ollama is running and ready for natural language queries"
                });
            }
            else
            {
                return Ok(new {
                    status = "disconnected",
                    message = $"Ollama responded with status: {response.StatusCode}"
                });
            }
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "Failed to connect to Ollama at {BaseUrl}", settings.BaseUrl);
            return Ok(new {
                status = "disconnected",
                message = "Ollama service is not available"
            });
        }
        catch (TaskCanceledException)
        {
            return Ok(new {
                status = "disconnected",
                message = "Connection to Ollama timed out"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error testing Ollama connection");
            return StatusCode(500, new { message = "Error testing connection" });
        }
    }

    public sealed class DbisamConnectionTestDto
    {
        public string? ConnectionString { get; init; }
    }

    [HttpPost("test-dbisam")]
    public async Task<IActionResult> TestDbisamConnection([FromBody] DbisamConnectionTestDto settings, CancellationToken cancellationToken)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(settings.ConnectionString))
            {
                return Ok(new
                {
                    status = "error",
                    message = "Connection string is required",
                    driverInstalled = false
                });
            }

            // Test the connection
            var success = await _databaseService.TestConnectionAsync(
                settings.ConnectionString,
                DatabaseType.Dbisam,
                cancellationToken).ConfigureAwait(false);

            if (success)
            {
                // Fetch schema to provide additional validation
                var schema = await _databaseService.GetSchemaAsync(
                    settings.ConnectionString,
                    DatabaseType.Dbisam,
                    cancellationToken).ConfigureAwait(false);

                return Ok(new
                {
                    status = "connected",
                    message = $"Successfully connected to DBISAM database '{schema.Name}' with {schema.Tables.Count} tables",
                    driverInstalled = true,
                    tableCount = schema.Tables.Count,
                    databaseName = schema.Name
                });
            }

            return Ok(new
            {
                status = "disconnected",
                message = "Connection test failed",
                driverInstalled = false
            });
        }
        catch (OdbcException ex)
        {
            var errorResult = OdbcErrorHandler.AnalyzeException(ex);
            var driverInstalled = errorResult.Category != OdbcErrorHandler.OdbcErrorCategory.DriverNotFound;

            _logger.LogWarning(ex, "DBISAM connection test failed: {Category}", errorResult.Category);

            return Ok(new
            {
                status = "error",
                message = errorResult.UserMessage,
                driverInstalled,
                category = errorResult.Category.ToString(),
                troubleshooting = errorResult.TroubleshootingSteps
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error testing DBISAM connection");
            return Ok(new
            {
                status = "error",
                message = ex.Message,
                driverInstalled = false
            });
        }
    }
}