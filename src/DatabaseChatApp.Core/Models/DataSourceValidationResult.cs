using System;
using System.Collections.Generic;

namespace DatabaseChatApp.Core.Models;

public class DataSourceValidationResult
{
    public bool IsHealthy { get; set; }
    public string HealthStatus { get; set; } // "Healthy", "Warning", "Error"
    public string ValidationMessage { get; set; }
    public IReadOnlyList<string> ValidationErrors { get; set; }
    public IReadOnlyList<string> ValidationWarnings { get; set; }
    public DateTimeOffset ValidatedAt { get; set; }
    public TimeSpan ValidationDuration { get; set; }
}
