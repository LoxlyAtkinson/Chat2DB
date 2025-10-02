using System;
using DatabaseChatApp.Core.Configuration;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Services.Interfaces;
using DatabaseChatApp.Infrastructure.Services.Ai;
// using DatabaseChatApp.Infrastructure.Services.Analysis; // Disabled due to build issues
using DatabaseChatApp.Infrastructure.Services.Database;
using DatabaseChatApp.Infrastructure.Services.DataSources;
using DatabaseChatApp.Infrastructure.Services.Embedding;
// using DatabaseChatApp.Infrastructure.Services.Graph; // Disabled due to missing Neo4j package
using DatabaseChatApp.Infrastructure.Services.Memory;
using DatabaseChatApp.Infrastructure.Services.Vector;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DatabaseChatApp.Infrastructure.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        // Configuration options
        services.Configure<ChromaOptions>(configuration.GetSection(ChromaOptions.SectionName));
        services.Configure<Neo4jOptions>(configuration.GetSection(Neo4jOptions.SectionName));
        services.Configure<EmbeddingOptions>(configuration.GetSection(EmbeddingOptions.SectionName));

        // Add memory cache for schema caching (if not already added)
        services.AddMemoryCache();

        // Register AI providers with intelligent context dependencies
        services.AddSingleton<IAiProvider, OpenAiAiProvider>(provider =>
        {
            var optionsMonitor = provider.GetRequiredService<IOptionsMonitor<OpenAiOptions>>();
            var logger = provider.GetRequiredService<ILogger<OpenAiAiProvider>>();
            var syntaxValidator = provider.GetRequiredService<SqlServerSyntaxValidator>();
            var vectorStore = provider.GetService<IVectorStore>();
            var embeddingService = provider.GetService<IEmbeddingService>();
            var memoryService = provider.GetService<IMemoryService>();
            
            return new OpenAiAiProvider(optionsMonitor, logger, syntaxValidator, vectorStore, embeddingService, memoryService);
        });
        
        services.AddSingleton<IAiProvider, OllamaAiProvider>(provider =>
        {
            var httpClientFactory = provider.GetRequiredService<IHttpClientFactory>();
            var optionsMonitor = provider.GetRequiredService<IOptionsMonitor<OllamaOptions>>();
            var logger = provider.GetRequiredService<ILogger<OllamaAiProvider>>();
            var syntaxValidator = provider.GetRequiredService<SqlServerSyntaxValidator>();
            var vectorStore = provider.GetService<IVectorStore>();
            var embeddingService = provider.GetService<IEmbeddingService>();
            var memoryService = provider.GetService<IMemoryService>();
            
            return new OllamaAiProvider(httpClientFactory, optionsMonitor, logger, syntaxValidator, vectorStore, embeddingService, memoryService);
        });
        
        services.AddSingleton<AiService>();
        services.AddSingleton<IAiService>(provider => 
            new CachedAiService(provider.GetRequiredService<AiService>(), provider.GetRequiredService<ILogger<CachedAiService>>()));
        services.AddScoped<IDatabaseService, DatabaseService>();
        services.AddSingleton<SqlServerSyntaxValidator>();

        services.AddSingleton<IFileMetadataExtractor, DefaultFileMetadataExtractor>();
        services.AddSingleton<IDataSourceValidator, BasicDataSourceValidator>();
        services.AddSingleton<IDataSourceScanner, FileSystemDataSourceScanner>();
        services.AddSingleton<IDataSourceCatalog, InMemoryDataSourceCatalog>();
        
        // Schema extraction services
        services.AddSingleton<SqliteSchemaExtractionService>();
        services.AddSingleton<ISchemaExtractionService>(provider =>
        {
            var sqliteService = provider.GetRequiredService<SqliteSchemaExtractionService>();
            return new CompositeSchemaExtractionService(new[] { sqliteService });
        });
        
        // Semantic analysis services - temporarily disabled due to build issues
        // services.AddSingleton<ISemanticProfiler, DefaultSemanticProfiler>();
        
        // Vector store services - temporarily disabled due to build issues
        // services.AddHttpClient<IVectorStore, ChromaVectorStore>();
        
        // Knowledge graph services - temporarily disabled due to missing Neo4j package
        // services.AddSingleton<IKnowledgeGraphService, Neo4jKnowledgeGraphService>();
        
        // Simple embedding service only (enhanced version has build issues)
        services.AddSingleton<IEmbeddingService, SimpleEmbeddingService>();
        
        // Memory and learning services
        services.AddSingleton<IMemoryService, SqliteMemoryService>();
        
        // Health checks for external services (optional)
        // services.AddHealthChecks()
        //     .AddCheck<ChromaVectorStoreHealthCheck>("chromadb")
        //     .AddCheck<Neo4jHealthCheck>("neo4j");
        
        return services;
    }
}
