using DatabaseChatApp.Api.Services;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Services.Interfaces;
using DatabaseChatApp.Infrastructure.Services.Ai;
using DatabaseChatApp.Infrastructure.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Hosting;

var builder = WebApplication.CreateBuilder(args);

// Configure Kestrel for long-running AI operations
builder.WebHost.ConfigureKestrel(options =>
{
    // Disable minimum data rate to allow slow AI responses
    options.Limits.MinResponseDataRate = null;
    // Increase request timeout for LLM operations (5 minutes)
    options.Limits.KeepAliveTimeout = TimeSpan.FromMinutes(5);
    options.Limits.RequestHeadersTimeout = TimeSpan.FromMinutes(5);
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Add CORS support for frontend development
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5177", "http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Add health checks
builder.Services.AddHealthChecks()
    .AddCheck("self", () => Microsoft.Extensions.Diagnostics.HealthChecks.HealthCheckResult.Healthy("API is running"));

// Note: Commenting out advanced health checks that require additional packages
// These can be added later with proper NuGet packages:
// - AspNetCore.HealthChecks.SqlServer
// - AspNetCore.HealthChecks.Uris

// Configure request timeout for long-running AI operations
builder.Services.Configure<HostOptions>(opts => opts.ShutdownTimeout = TimeSpan.FromMinutes(5));

builder.Services.Configure<ChatOptions>(builder.Configuration.GetSection(ChatOptions.SectionName));
builder.Services.Configure<OpenAiOptions>(builder.Configuration.GetSection(OpenAiOptions.SectionName));
builder.Services.Configure<OllamaOptions>(builder.Configuration.GetSection(OllamaOptions.SectionName));

// Configure HttpClient with extended timeout for AI operations
builder.Services.AddHttpClient();

// Add memory cache for schema caching
builder.Services.AddMemoryCache();

builder.Services.AddSingleton<ISampleQueryCatalog, SampleQueryCatalog>();

// Register all infrastructure services (AI, Database, Memory, etc.)
builder.Services.AddApplicationServices(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Enable CORS
app.UseCors("AllowFrontend");

app.UseAuthorization();

// Map health check endpoints
app.MapHealthChecks("/health");
app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});
app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = _ => false // Only basic liveness, no dependency checks
});

app.MapControllers();

// Enable static files for frontend serving
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("/index.html");

app.Run();


public partial class Program
{
}

