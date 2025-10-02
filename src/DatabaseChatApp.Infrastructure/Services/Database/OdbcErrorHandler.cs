using System.Data.Odbc;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.Database;

/// <summary>
/// Utility class for analyzing and categorizing ODBC exceptions
/// </summary>
public static class OdbcErrorHandler
{
    /// <summary>
    /// Categories of ODBC errors
    /// </summary>
    public enum OdbcErrorCategory
    {
        DriverNotFound,
        InvalidPath,
        FileLocked,
        InvalidDsn,
        ConnectionTimeout,
        AuthenticationFailed,
        UnknownError
    }

    /// <summary>
    /// Result of ODBC error analysis
    /// </summary>
    public class OdbcErrorResult
    {
        public OdbcErrorCategory Category { get; init; }
        public string UserMessage { get; init; } = string.Empty;
        public string TechnicalDetails { get; init; } = string.Empty;
        public string SqlState { get; init; } = string.Empty;
        public int NativeError { get; init; }
        public string[] TroubleshootingSteps { get; init; } = Array.Empty<string>();
    }

    /// <summary>
    /// Analyzes an ODBC exception and categorizes it with user-friendly messages
    /// </summary>
    public static OdbcErrorResult AnalyzeException(OdbcException ex)
    {
        var sqlState = ex.Errors.Count > 0 ? ex.Errors[0].SQLState : string.Empty;
        var nativeError = ex.Errors.Count > 0 ? ex.Errors[0].NativeError : 0;
        var message = ex.Message.ToLowerInvariant();

        var category = DetermineCategory(sqlState, nativeError, message);
        var userMessage = GetUserMessage(category);
        var troubleshootingSteps = GetTroubleshootingSteps(category);

        return new OdbcErrorResult
        {
            Category = category,
            UserMessage = userMessage,
            TechnicalDetails = $"SqlState: {sqlState}, NativeError: {nativeError}, Message: {ex.Message}",
            SqlState = sqlState,
            NativeError = nativeError,
            TroubleshootingSteps = troubleshootingSteps
        };
    }

    /// <summary>
    /// Quick check if the exception is a driver not found error
    /// </summary>
    public static bool IsDriverNotFoundError(OdbcException ex)
    {
        var sqlState = ex.Errors.Count > 0 ? ex.Errors[0].SQLState : string.Empty;
        var message = ex.Message.ToLowerInvariant();

        return sqlState == "IM002" || message.Contains("driver") || message.Contains("data source name");
    }

    /// <summary>
    /// Validates connection string format and provides diagnostics
    /// </summary>
    public static string GetConnectionStringDiagnostics(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            return "Connection string is empty";

        var lower = connectionString.ToLowerInvariant();
        var issues = new List<string>();

        if (!lower.Contains("driver=") && !lower.Contains("dsn="))
            issues.Add("Missing 'Driver=' or 'DSN=' parameter");

        if (!lower.Contains("database=") && !lower.Contains("dbq="))
            issues.Add("Missing 'Database=' or 'DBQ=' parameter");

        return issues.Count > 0
            ? $"Connection string issues: {string.Join(", ", issues)}"
            : "Connection string format appears valid";
    }

    /// <summary>
    /// Removes sensitive data from connection string for safe logging
    /// </summary>
    public static string SanitizeConnectionString(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            return string.Empty;

        // Remove password and sensitive parameters
        var parts = connectionString.Split(';', StringSplitOptions.RemoveEmptyEntries);
        var sanitized = parts
            .Where(part => !part.Trim().StartsWith("Pwd=", StringComparison.OrdinalIgnoreCase) &&
                          !part.Trim().StartsWith("Password=", StringComparison.OrdinalIgnoreCase) &&
                          !part.Trim().StartsWith("UID=", StringComparison.OrdinalIgnoreCase) &&
                          !part.Trim().StartsWith("User=", StringComparison.OrdinalIgnoreCase))
            .Select(part => part.Trim());

        return string.Join("; ", sanitized);
    }

    private static OdbcErrorCategory DetermineCategory(string sqlState, int nativeError, string message)
    {
        // Check SqlState first (most reliable)
        return sqlState switch
        {
            "IM002" => OdbcErrorCategory.DriverNotFound,
            "42S02" => OdbcErrorCategory.InvalidPath,
            "IM007" => OdbcErrorCategory.InvalidDsn,
            "HYT00" or "HYT01" => OdbcErrorCategory.ConnectionTimeout,
            "28000" => OdbcErrorCategory.AuthenticationFailed,
            _ => DetermineCategoryFromMessage(message)
        };
    }

    private static OdbcErrorCategory DetermineCategoryFromMessage(string message)
    {
        if (message.Contains("driver") || message.Contains("data source name"))
            return OdbcErrorCategory.DriverNotFound;

        if (message.Contains("database") || message.Contains("path") || message.Contains("file") || message.Contains("directory"))
            return OdbcErrorCategory.InvalidPath;

        if (message.Contains("locked") || message.Contains("in use") || message.Contains("access denied"))
            return OdbcErrorCategory.FileLocked;

        if (message.Contains("timeout") || message.Contains("timed out"))
            return OdbcErrorCategory.ConnectionTimeout;

        if (message.Contains("authentication") || message.Contains("login") || message.Contains("password"))
            return OdbcErrorCategory.AuthenticationFailed;

        return OdbcErrorCategory.UnknownError;
    }

    private static string GetUserMessage(OdbcErrorCategory category)
    {
        return category switch
        {
            OdbcErrorCategory.DriverNotFound =>
                "DBISAM ODBC driver is not installed. Please install the driver and try again.",
            OdbcErrorCategory.InvalidPath =>
                "The database path is invalid or the database files cannot be found.",
            OdbcErrorCategory.FileLocked =>
                "The database files are locked by another application. Please close other programs accessing the database.",
            OdbcErrorCategory.InvalidDsn =>
                "The ODBC Data Source Name (DSN) is not configured correctly.",
            OdbcErrorCategory.ConnectionTimeout =>
                "Connection to the database timed out. Please check if the database is accessible.",
            OdbcErrorCategory.AuthenticationFailed =>
                "Authentication failed. Please check your username and password.",
            _ => "An unexpected error occurred while connecting to the database."
        };
    }

    private static string[] GetTroubleshootingSteps(OdbcErrorCategory category)
    {
        return category switch
        {
            OdbcErrorCategory.DriverNotFound => new[]
            {
                "Download and install the DBISAM ODBC driver from Elevate Software",
                "Restart the application after installation",
                "Verify the driver is listed in ODBC Data Source Administrator (odbcad32.exe)"
            },
            OdbcErrorCategory.InvalidPath => new[]
            {
                "Verify the database folder path exists",
                "Check that .dat files are present in the folder",
                "Ensure you have read permissions for the folder",
                "Try using an absolute path instead of a relative path"
            },
            OdbcErrorCategory.FileLocked => new[]
            {
                "Close any other applications accessing the database",
                "Check if DBISAM Server is running and locking the files",
                "Restart your computer if the issue persists",
                "Verify no other instances of this application are running"
            },
            OdbcErrorCategory.InvalidDsn => new[]
            {
                "Open ODBC Data Source Administrator (odbcad32.exe)",
                "Verify the DSN exists in System DSN or User DSN",
                "Recreate the DSN if necessary",
                "Use a connection string with Driver= instead of DSN="
            },
            OdbcErrorCategory.ConnectionTimeout => new[]
            {
                "Check if the database server is running",
                "Verify network connectivity to the database server",
                "Increase the connection timeout value",
                "Check firewall settings"
            },
            OdbcErrorCategory.AuthenticationFailed => new[]
            {
                "Verify the username and password are correct",
                "Check if the user account has permissions to access the database",
                "Ensure the authentication method is supported",
                "Try using Windows authentication if available"
            },
            _ => new[]
            {
                "Check the application logs for detailed error information",
                "Verify the connection string format",
                "Contact support if the issue persists"
            }
        };
    }
}
