using System;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Core.Storage;

namespace DatabaseChatApp.Infrastructure.Services.DataSources;

public class BasicDataSourceValidator : IDataSourceValidator
{
    public async Task<DataSourceValidationResult> ValidateAsync(DataFileDescriptor file, CancellationToken cancellationToken)
    {
        var result = new DataSourceValidationResult
        {
            ValidatedAt = DateTimeOffset.UtcNow,
            ValidationErrors = new List<string>(),
            ValidationWarnings = new List<string>()
        };
        try
        {
            if (!File.Exists(file.FullPath))
            {
                result.IsHealthy = false;
                result.HealthStatus = "Error";
                result.ValidationMessage = "File does not exist.";
                result.ValidationErrors = new List<string> { "File not found." };
                return result;
            }
            var info = new FileInfo(file.FullPath);
            if (info.Length == 0)
            {
                result.IsHealthy = false;
                result.HealthStatus = "Warning";
                result.ValidationMessage = "File is empty.";
                result.ValidationWarnings = new List<string> { "File size is zero." };
            }
            else
            {
                result.IsHealthy = true;
                result.HealthStatus = "Healthy";
                result.ValidationMessage = "File is accessible and non-empty.";
            }
        }
        catch (Exception ex)
        {
            result.IsHealthy = false;
            result.HealthStatus = "Error";
            result.ValidationMessage = ex.Message;
            result.ValidationErrors = new List<string> { ex.Message };
        }
        result.ValidationDuration = TimeSpan.Zero; // For simplicity
        return await Task.FromResult(result);
    }

    public async Task<IReadOnlyList<DataSourceValidationResult>> ValidateBatchAsync(IEnumerable<DataFileDescriptor> files, CancellationToken cancellationToken)
    {
        var results = new List<DataSourceValidationResult>();
        foreach (var file in files)
        {
            results.Add(await ValidateAsync(file, cancellationToken));
        }
        return results;
    }
}
