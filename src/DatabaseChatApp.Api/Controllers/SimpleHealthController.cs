using Microsoft.AspNetCore.Mvc;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SimpleHealthController : ControllerBase
{
    [HttpGet]
    public IActionResult GetHealth()
    {
        return Ok(new { status = "healthy", timestamp = DateTime.UtcNow });
    }

    [HttpGet("ollama")]
    public async Task<IActionResult> GetOllamaHealth()
    {
        try
        {
            using var httpClient = new HttpClient();
            httpClient.Timeout = TimeSpan.FromSeconds(5);
            var response = await httpClient.GetAsync("http://localhost:11434/api/tags");
            
            if (response.IsSuccessStatusCode)
            {
                return Ok(new { status = "connected", message = "Ollama is running and accessible" });
            }
            else
            {
                return StatusCode(503, new { status = "error", message = "Ollama service returned error" });
            }
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { status = "error", message = "Ollama service unavailable", error = ex.Message });
        }
    }
}

[ApiController]
[Route("api/[controller]")]
public class SimpleSettingsController : ControllerBase
{
    [HttpPost("test-ollama")]
    public async Task<IActionResult> TestOllama()
    {
        try
        {
            using var httpClient = new HttpClient();
            httpClient.Timeout = TimeSpan.FromSeconds(10);
            var response = await httpClient.GetAsync("http://localhost:11434/api/tags");
            
            if (response.IsSuccessStatusCode)
            {
                return Ok(new { status = "success", message = "Successfully connected to Ollama", endpoint = "http://localhost:11434" });
            }
            else
            {
                return BadRequest(new { status = "error", message = "Cannot connect to Ollama service" });
            }
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { status = "error", message = "Connection test failed", error = ex.Message });
        }
    }

    [HttpGet("ai-providers")]
    public IActionResult GetAiProviders()
    {
        return Ok(new { 
            currentProvider = "Ollama",
            providers = new[] { "Ollama", "OpenAI", "Azure" },
            status = "configured"
        });
    }
}

[ApiController]
[Route("api/[controller]")]
public class SimpleDatabaseController : ControllerBase
{
    [HttpGet("info")]
    public IActionResult GetDatabaseInfo()
    {
        return Ok(new { status = "ready", message = "Database connection ready for configuration" });
    }

    [HttpPost("sample-queries/run")]
    public IActionResult RunSampleQuery()
    {
        return Ok(new { status = "demo", message = "Sample query execution (demo mode)" });
    }
}