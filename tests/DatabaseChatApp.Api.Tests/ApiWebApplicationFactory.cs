using System;
using System.Collections.Generic;
using DatabaseChatApp.Api.Tests.TestDoubles;
using DatabaseChatApp.Core.Services.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace DatabaseChatApp.Api.Tests;

public sealed class ApiWebApplicationFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((context, configuration) =>
        {
            var overrides = new Dictionary<string, string?>
            {
                ["ConnectionStrings:SqlServer"] = Environment.GetEnvironmentVariable("TEST_SQLSERVER_CONNECTION"),
                ["Chat:Provider"] = "Ollama"
            };
            configuration.AddInMemoryCollection(overrides);
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IAiService>();
            services.AddSingleton<IAiService, FakeAiService>();
        });
    }
}
