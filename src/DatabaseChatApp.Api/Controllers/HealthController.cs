using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using System.Net;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Configuration;
using Microsoft.Extensions.Options;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly ILogger<HealthController> _logger;
    private readonly IConfiguration _configuration;
    private readonly HealthCheckService _healthCheckService;

    public HealthController(
        ILogger<HealthController> logger,
        IConfiguration configuration,
        HealthCheckService healthCheckService)
    {
        _logger = logger;
        _configuration = configuration;
        _healthCheckService = healthCheckService;
    }

    /// <summary>
    /// General health check endpoint
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetHealth()
    {
        try
        {
            var healthReport = await _healthCheckService.CheckHealthAsync();
            
            var response = new
            {
                status = healthReport.Status.ToString().ToLower(),
                timestamp = DateTime.UtcNow,
                duration = healthReport.TotalDuration.TotalMilliseconds,
                checks = healthReport.Entries.ToDictionary(
                    entry => entry.Key,
                    entry => new
                    {
                        status = entry.Value.Status.ToString().ToLower(),
                        description = entry.Value.Description,
                        duration = entry.Value.Duration.TotalMilliseconds,
                        data = entry.Value.Data
                    }
                )
            };

            var statusCode = healthReport.Status switch
            {
                HealthStatus.Healthy => (int)HttpStatusCode.OK,
                HealthStatus.Degraded => (int)HttpStatusCode.OK,
                HealthStatus.Unhealthy => (int)HttpStatusCode.ServiceUnavailable,
                _ => (int)HttpStatusCode.OK
            };

            return StatusCode(statusCode, response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Health check failed");
            return StatusCode(500, new
            {
                status = "unhealthy",
                timestamp = DateTime.UtcNow,
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Database connectivity health check
    /// </summary>
    [HttpGet("database")]
    public async Task<IActionResult> GetDatabaseHealth()
    {
        try
        {
            var connectionString = _configuration.GetConnectionString("SqlServer");
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                return Ok(new
                {
                    status = "unhealthy",
                    timestamp = DateTime.UtcNow,
                    error = "Connection string not configured"
                });
            }

            // Simple connectivity check
            using var connection = new Microsoft.Data.SqlClient.SqlConnection(connectionString);
            var startTime = DateTime.UtcNow;
            await connection.OpenAsync();
            var duration = DateTime.UtcNow - startTime;

            return Ok(new
            {
                status = "healthy",
                timestamp = DateTime.UtcNow,
                duration = duration.TotalMilliseconds,
                database = connection.Database,
                server = connection.DataSource
            });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Database health check failed");
            return Ok(new
            {
                status = "unhealthy",
                timestamp = DateTime.UtcNow,
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Ollama AI service health check
    /// </summary>
    [HttpGet("ollama")]
    public async Task<IActionResult> GetOllamaHealth()
    {
        try
        {
            var ollamaOptions = _configuration.GetSection("Ollama");
            var baseUrl = ollamaOptions.GetValue<string>("BaseUrl") ?? "http://localhost:11434";
            
            using var httpClient = new HttpClient();
            httpClient.Timeout = TimeSpan.FromSeconds(10);
            
            var startTime = DateTime.UtcNow;
            var response = await httpClient.GetAsync($"{baseUrl}/api/tags");
            var duration = DateTime.UtcNow - startTime;

            if (response.IsSuccessStatusCode)
            {
                var content = await response.Content.ReadAsStringAsync();
                return Ok(new
                {
                    status = "healthy",
                    timestamp = DateTime.UtcNow,
                    duration = duration.TotalMilliseconds,
                    baseUrl = baseUrl,
                    responseSize = content.Length
                });
            }
            else
            {
                return Ok(new
                {
                    status = "unhealthy",
                    timestamp = DateTime.UtcNow,
                    duration = duration.TotalMilliseconds,
                    error = $"HTTP {response.StatusCode}: {response.ReasonPhrase}",
                    baseUrl = baseUrl
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ollama health check failed");
            return Ok(new
            {
                status = "unhealthy",
                timestamp = DateTime.UtcNow,
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Readiness probe for container orchestration
    /// </summary>
    [HttpGet("ready")]
    public async Task<IActionResult> GetReadiness()
    {
        try
        {
            var healthReport = await _healthCheckService.CheckHealthAsync();
            
            // Ready if no unhealthy services
            var isReady = healthReport.Status != HealthStatus.Unhealthy;
            
            var response = new
            {
                status = isReady ? "ready" : "not_ready",
                timestamp = DateTime.UtcNow,
                checks = healthReport.Entries.Count,
                healthy = healthReport.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                degraded = healthReport.Entries.Count(e => e.Value.Status == HealthStatus.Degraded),
                unhealthy = healthReport.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy)
            };

            return isReady ? Ok(response) : StatusCode(503, response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Readiness check failed");
            return StatusCode(503, new
            {
                status = "not_ready",
                timestamp = DateTime.UtcNow,
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Liveness probe for container orchestration
    /// </summary>
    [HttpGet("live")]
    public IActionResult GetLiveness()
    {
        // Simple liveness check - if we can respond, we're alive
        return Ok(new
        {
            status = "alive",
            timestamp = DateTime.UtcNow,
            uptime = Environment.TickCount64 / 1000.0 // seconds
        });
    }
}