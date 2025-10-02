using Microsoft.AspNetCore.Mvc;
using System.Diagnostics;

namespace DatabaseChatApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OllamaController : ControllerBase
{
    private readonly ILogger<OllamaController> _logger;

    public OllamaController(ILogger<OllamaController> logger)
    {
        _logger = logger;
    }

    [HttpPost("start")]
    public async Task<IActionResult> StartOllama()
    {
        try
        {
            _logger.LogInformation("Attempting to start Ollama service...");

            // Check if Ollama is already running
            var existingProcess = Process.GetProcessesByName("ollama");
            if (existingProcess.Length > 0)
            {
                _logger.LogInformation("Ollama is already running");
                return Ok(new { message = "Ollama is already running", status = "running" });
            }

            // Start Ollama as a background service
            var startInfo = new ProcessStartInfo
            {
                FileName = "ollama",
                Arguments = "serve",
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true
            };

            var process = Process.Start(startInfo);
            
            if (process == null)
            {
                _logger.LogError("Failed to start Ollama process");
                return BadRequest(new { message = "Failed to start Ollama", status = "error" });
            }

            _logger.LogInformation($"Ollama process started with PID: {process.Id}");

            // Give Ollama a moment to start up
            await Task.Delay(2000);

            return Ok(new { 
                message = "Ollama started successfully", 
                status = "started",
                processId = process.Id 
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error starting Ollama: {Message}", ex.Message);
            return StatusCode(500, new { 
                message = $"Error starting Ollama: {ex.Message}", 
                status = "error" 
            });
        }
    }

    [HttpGet("status")]
    public async Task<IActionResult> GetOllamaStatus()
    {
        try
        {
            // Check if Ollama process is running
            var processes = Process.GetProcessesByName("ollama");
            var isProcessRunning = processes.Length > 0;

            // Try to connect to Ollama API
            using var httpClient = new HttpClient();
            httpClient.Timeout = TimeSpan.FromSeconds(5);
            
            try
            {
                var response = await httpClient.GetAsync("http://localhost:11434/api/tags");
                var isApiResponding = response.IsSuccessStatusCode;

                return Ok(new
                {
                    isProcessRunning,
                    isApiResponding,
                    status = isApiResponding ? "connected" : (isProcessRunning ? "starting" : "stopped"),
                    processCount = processes.Length
                });
            }
            catch (HttpRequestException)
            {
                return Ok(new
                {
                    isProcessRunning,
                    isApiResponding = false,
                    status = isProcessRunning ? "starting" : "stopped",
                    processCount = processes.Length
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error checking Ollama status: {Message}", ex.Message);
            return StatusCode(500, new { 
                message = $"Error checking Ollama status: {ex.Message}", 
                status = "error" 
            });
        }
    }

    [HttpPost("stop")]
    public IActionResult StopOllama()
    {
        try
        {
            _logger.LogInformation("Attempting to stop Ollama service...");

            var processes = Process.GetProcessesByName("ollama");
            
            if (processes.Length == 0)
            {
                return Ok(new { message = "Ollama is not running", status = "stopped" });
            }

            foreach (var process in processes)
            {
                try
                {
                    process.Kill();
                    process.WaitForExit(5000); // Wait up to 5 seconds
                    _logger.LogInformation($"Stopped Ollama process with PID: {process.Id}");
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, $"Failed to stop process {process.Id}: {ex.Message}");
                }
            }

            return Ok(new { 
                message = "Ollama stopped successfully", 
                status = "stopped",
                processesTerminated = processes.Length 
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error stopping Ollama: {Message}", ex.Message);
            return StatusCode(500, new { 
                message = $"Error stopping Ollama: {ex.Message}", 
                status = "error" 
            });
        }
    }
}