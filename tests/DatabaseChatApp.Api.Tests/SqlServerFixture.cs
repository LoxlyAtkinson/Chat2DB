using System;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Xunit;

namespace DatabaseChatApp.Api.Tests;

public sealed class SqlServerFixture : IAsyncLifetime
{
    public string ConnectionString { get; } = "Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;MultipleActiveResultSets=true";

    public async Task InitializeAsync()
    {
        Environment.SetEnvironmentVariable("TEST_SQLSERVER_CONNECTION", ConnectionString);
        await EnsureDatabaseAsync().ConfigureAwait(false);
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task EnsureDatabaseAsync()
    {
        const string createDatabaseSql = "IF DB_ID('ChatDbDev') IS NULL CREATE DATABASE ChatDbDev;";
        await using (var masterConnection = new SqlConnection("Server=(localdb)\\MSSQLLocalDB;Database=master;Trusted_Connection=True;MultipleActiveResultSets=true"))
        {
            await masterConnection.OpenAsync().ConfigureAwait(false);
            await using var createCommand = new SqlCommand(createDatabaseSql, masterConnection);
            await createCommand.ExecuteNonQueryAsync().ConfigureAwait(false);
        }

        var seedSql = @"IF OBJECT_ID('dbo.Users','U') IS NULL
BEGIN
    CREATE TABLE dbo.Users(
        Id INT IDENTITY PRIMARY KEY,
        Name NVARCHAR(100) NOT NULL,
        Email NVARCHAR(200) NOT NULL,
        Age INT NULL
    );
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Users)
BEGIN
    INSERT INTO dbo.Users(Name, Email, Age)
    VALUES ('John Doe','john@example.com',30),
           ('Jane Smith','jane@example.com',27),
           ('Sam Carter','sam@example.com',35);
END;";

        await using var appConnection = new SqlConnection(ConnectionString);
        await appConnection.OpenAsync().ConfigureAwait(false);
        await using var seedCommand = new SqlCommand(seedSql, appConnection);
        await seedCommand.ExecuteNonQueryAsync().ConfigureAwait(false);
    }
}
