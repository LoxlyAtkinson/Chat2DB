using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;

namespace DatabaseChatApp.Infrastructure.Services.Ai;

public sealed class SqlServerSyntaxValidator
{
    private static readonly Regex BacktickPattern = new(@"`([^`]+)`", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex LimitPattern = new(@"\bLIMIT\s+(\d+)\b", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex MySqlFunctionPattern = new(@"\b(NOW\(\)|CONCAT\(|IFNULL\(|SUBSTRING_INDEX\()\b", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex SqliteMasterPattern = new(@"sqlite_master", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex SqlitePragmaPattern = new(@"\bPRAGMA\b", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    
    private readonly ILogger<SqlServerSyntaxValidator> _logger;

    public SqlServerSyntaxValidator(ILogger<SqlServerSyntaxValidator> logger)
    {
        _logger = logger;
    }

    public ValidationResult ValidateAndCorrect(string sql)
    {
        if (string.IsNullOrWhiteSpace(sql))
        {
            return new ValidationResult
            {
                OriginalSql = sql,
                CorrectedSql = sql,
                IsValid = false,
                HasCorrections = false,
                ValidationErrors = ["SQL query is empty or null"]
            };
        }

        // First, try to extract SQL from AI response that may contain explanatory text
        var extractedSql = ExtractSqlFromResponse(sql);
        var correctedSql = extractedSql;
        var corrections = new List<string>();
        var errors = new List<string>();
        var hasCorrections = false;

        // 1. Replace backticks with square brackets
        if (BacktickPattern.IsMatch(correctedSql))
        {
            var backtickMatches = BacktickPattern.Matches(correctedSql);
            correctedSql = BacktickPattern.Replace(correctedSql, "[$1]");
            corrections.Add($"Replaced {backtickMatches.Count} backtick identifiers with square brackets");
            hasCorrections = true;
            
            _logger.LogWarning("AI generated SQL with backticks, corrected to square brackets. Original: {OriginalSql}", sql);
        }

        // 2. Replace LIMIT with TOP
        if (LimitPattern.IsMatch(correctedSql))
        {
            correctedSql = LimitPattern.Replace(correctedSql, match =>
            {
                var limitValue = match.Groups[1].Value;
                corrections.Add($"Replaced 'LIMIT {limitValue}' with 'TOP {limitValue}'");
                hasCorrections = true;
                return $"TOP {limitValue}";
            });
            
            _logger.LogWarning("AI generated SQL with LIMIT clause, corrected to TOP. Original: {OriginalSql}", sql);
        }

        if (SqliteMasterPattern.IsMatch(correctedSql))
        {
            corrections.Add("Replaced sqlite_master metadata query with SQL Server INFORMATION_SCHEMA tables");
            correctedSql = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE'";
            hasCorrections = true;
            _logger.LogWarning("AI generated SQL referencing sqlite_master; substituted SQL Server metadata query. Original: {OriginalSql}", sql);
        }

        if (SqlitePragmaPattern.IsMatch(correctedSql))
        {
            corrections.Add("Removed PRAGMA statement (not supported in SQL Server)");
            correctedSql = Regex.Replace(correctedSql, @"\bPRAGMA\b[^;]*;?", string.Empty, RegexOptions.IgnoreCase).Trim();
            hasCorrections = true;
        }

        // 3. Detect MySQL-specific functions (report as errors, don't auto-correct)
        var mysqlFunctionMatches = MySqlFunctionPattern.Matches(correctedSql);
        foreach (Match match in mysqlFunctionMatches)
        {
            errors.Add($"Non-SQL Server function detected: {match.Value}");
        }

        // 4. Additional validations
        ValidateBasicSqlStructure(correctedSql, errors);

        var isValid = errors.Count == 0;

        var result = new ValidationResult
        {
            OriginalSql = sql,
            CorrectedSql = correctedSql,
            IsValid = isValid,
            HasCorrections = hasCorrections,
            Corrections = corrections.AsReadOnly(),
            ValidationErrors = errors.AsReadOnly()
        };

        if (hasCorrections)
        {
            _logger.LogInformation("SQL syntax corrections applied: {Corrections}", string.Join("; ", corrections));
        }

        if (!isValid)
        {
            _logger.LogError("SQL validation failed: {Errors}", string.Join("; ", errors));
        }

        return result;
    }

    private static string ExtractSqlFromResponse(string response)
    {
        if (string.IsNullOrWhiteSpace(response))
            return response;

        // First check if the response is already valid SQL
        if (IsValidSqlStatement(response.Trim()))
            return response.Trim();

        // Look for SQL code blocks (markdown format)
        var codeBlockPattern = new Regex(@"```(?:sql)?\s*\n?(.*?)\n?```", RegexOptions.Singleline | RegexOptions.IgnoreCase);
        var codeBlockMatch = codeBlockPattern.Match(response);
        if (codeBlockMatch.Success)
        {
            var sqlFromCodeBlock = codeBlockMatch.Groups[1].Value.Trim();
            if (IsValidSqlStatement(sqlFromCodeBlock))
                return sqlFromCodeBlock;
        }

        // Look for SQL statements line by line
        var lines = response.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
        foreach (var line in lines)
        {
            var trimmedLine = line.Trim();
            if (IsValidSqlStatement(trimmedLine))
                return trimmedLine;
        }

        // Look for SQL patterns after common prefixes
        var prefixPatterns = new[]
        {
            @"(?:SQL|Query|Statement):\s*(.*)",
            @"(?:Here's|Here is)\s+(?:the|a)\s+(?:SQL|query).*?:\s*(.*)",
            @"(?:The|A)\s+(?:SQL|query)\s+(?:is|would be):\s*(.*)",
            @"```\s*(SELECT.*?)```",
            @"```\s*(INSERT.*?)```",
            @"```\s*(UPDATE.*?)```",
            @"```\s*(DELETE.*?)```"
        };

        foreach (var pattern in prefixPatterns)
        {
            var match = Regex.Match(response, pattern, RegexOptions.Singleline | RegexOptions.IgnoreCase);
            if (match.Success)
            {
                var extractedSql = match.Groups[1].Value.Trim();
                if (IsValidSqlStatement(extractedSql))
                    return extractedSql;
            }
        }

        // Look for any valid SQL statement anywhere in the response
        var sqlPattern = new Regex(@"\b(SELECT|INSERT|UPDATE|DELETE|WITH|EXEC|DECLARE)\b.*?(?=\n\n|\r\n\r\n|$)", RegexOptions.Singleline | RegexOptions.IgnoreCase);
        var sqlMatch = sqlPattern.Match(response);
        if (sqlMatch.Success)
        {
            var extractedSql = sqlMatch.Value.Trim();
            if (IsValidSqlStatement(extractedSql))
                return extractedSql;
        }

        // If no SQL found, return original response
        return response;
    }

    private static void ValidateBasicSqlStructure(string sql, List<string> errors)
    {
        var trimmedSql = sql.Trim();

        // Check for basic SQL statement structure
        if (!IsValidSqlStatement(trimmedSql))
        {
            errors.Add("Does not appear to be a valid SQL statement");
            return;
        }

        // Check for balanced parentheses
        if (!HasBalancedParentheses(trimmedSql))
        {
            errors.Add("Unbalanced parentheses in SQL statement");
        }

        // Check for basic SQL injection patterns (very basic check)
        if (ContainsSuspiciousPatterns(trimmedSql))
        {
            errors.Add("Contains potentially suspicious SQL patterns");
        }
    }

    private static bool IsValidSqlStatement(string sql)
    {
        if (string.IsNullOrWhiteSpace(sql))
            return false;

        var upperSql = sql.ToUpperInvariant();
        return upperSql.StartsWith("SELECT") ||
               upperSql.StartsWith("INSERT") ||
               upperSql.StartsWith("UPDATE") ||
               upperSql.StartsWith("DELETE") ||
               upperSql.StartsWith("WITH") ||
               upperSql.StartsWith("EXEC") ||
               upperSql.StartsWith("DECLARE");
    }

    private static bool HasBalancedParentheses(string sql)
    {
        var count = 0;
        foreach (var ch in sql)
        {
            if (ch == '(') count++;
            else if (ch == ')') count--;
            
            if (count < 0) return false; // More closing than opening
        }
        return count == 0; // Should be balanced
    }

    private static bool ContainsSuspiciousPatterns(string sql)
    {
        var upperSql = sql.ToUpperInvariant();
        
        // Very basic injection pattern detection
        var suspiciousPatterns = new[]
        {
            "'; DROP",
            "; DROP",
            "UNION ALL SELECT",
            "UNION SELECT",
            "1=1",
            "OR 1=1",
            "AND 1=1"
        };

        return suspiciousPatterns.Any(pattern => upperSql.Contains(pattern));
    }
}

public sealed class ValidationResult
{
    public required string OriginalSql { get; init; }
    public required string CorrectedSql { get; init; }
    public required bool IsValid { get; init; }
    public required bool HasCorrections { get; init; }
    public IReadOnlyList<string> Corrections { get; init; } = Array.Empty<string>();
    public IReadOnlyList<string> ValidationErrors { get; init; } = Array.Empty<string>();
}