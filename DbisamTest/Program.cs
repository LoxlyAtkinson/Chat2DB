using System;
using System.Threading.Tasks;
using DatabaseChatApp.Core.Models;
using DatabaseChatApp.Core.Services;
using DatabaseChatApp.Infrastructure.Services.DataSources;
using DatabaseChatApp.Infrastructure.Services.Database;

namespace DatabaseChatApp.Test
{
    class TestDbisamIntegration
    {
        static async Task Main(string[] args)
        {
            Console.WriteLine("=== DBISAM Integration Test ===");
            Console.WriteLine();
            
            // Test 1: File Scanner
            Console.WriteLine("1. Testing File Scanner...");
            var scanner = new FileSystemDataSourceScanner();
            
            try
            {
                var scanResult = await scanner.ScanAsync(@"D:\IQRetail");
                Console.WriteLine($"   ✓ Scan completed successfully");
                Console.WriteLine($"   ✓ Total files found: {scanResult.Files.Count}");
                
                var dbisamFiles = 0;
                foreach (var file in scanResult.Files)
                {
                    if (file.FileType == "Dbisam" || file.FileType == "DbisamIndex")
                    {
                        dbisamFiles++;
                        Console.WriteLine($"   ✓ Found DBISAM file: {file.Name} ({file.Extension})");
                        if (dbisamFiles >= 5) // Limit output to first 5 files
                        {
                            Console.WriteLine($"   ... and {scanResult.Files.Count - dbisamFiles} more files");
                            break;
                        }
                    }
                }
                Console.WriteLine($"   ✓ DBISAM files detected: {dbisamFiles}");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"   ✗ File scanner failed: {ex.Message}");
                return;
            }
            
            Console.WriteLine();
            
            // Test 2: Database Service Initialization
            Console.WriteLine("2. Testing Database Service...");
            var dbService = new DatabaseService();
            Console.WriteLine("   ✓ Database service created successfully");
            
            Console.WriteLine();
            
            // Test 3: DBISAM Connection Test
            Console.WriteLine("3. Testing DBISAM Connection...");
            
            // Common DBISAM connection string formats to try
            var connectionStrings = new[]
            {
                @"Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\IQEnterprise\001;",
                @"Driver={DBISAM 4 ODBC Driver};Database=D:\IQRetail\IQEnterprise\Companys;",
                @"DSN=DBISAM;Database=D:\IQRetail\IQEnterprise\001;",
                @"Driver=DBISAM;Database=D:\IQRetail\IQEnterprise\001;"
            };
            
            bool connectionSuccessful = false;
            string workingConnectionString = null;
            
            foreach (var connStr in connectionStrings)
            {
                try
                {
                    Console.WriteLine($"   Trying: {connStr}");
                    var result = await dbService.TestConnectionAsync(connStr, DatabaseType.Dbisam);
                    if (result)
                    {
                        Console.WriteLine($"   ✓ Connection successful!");
                        connectionSuccessful = true;
                        workingConnectionString = connStr;
                        break;
                    }
                    else
                    {
                        Console.WriteLine($"   ✗ Connection failed (returned false)");
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"   ✗ Connection failed: {ex.Message}");
                }
            }
            
            if (!connectionSuccessful)
            {
                Console.WriteLine("   ⚠ No successful connections. This may indicate:");
                Console.WriteLine("     - DBISAM ODBC driver not installed");
                Console.WriteLine("     - Database files are locked");
                Console.WriteLine("     - Incorrect connection string format");
                Console.WriteLine("   📋 Next steps: Install DBISAM ODBC driver");
                return;
            }
            
            Console.WriteLine();
            
            // Test 4: Schema Extraction
            Console.WriteLine("4. Testing Schema Extraction...");
            try
            {
                var schema = await dbService.GetSchemaAsync(workingConnectionString, DatabaseType.Dbisam);
                Console.WriteLine($"   ✓ Schema extraction successful!");
                Console.WriteLine($"   ✓ Tables found: {schema.Tables.Count}");
                
                foreach (var table in schema.Tables)
                {
                    Console.WriteLine($"   ✓ Table: {table.Name} ({table.Columns.Count} columns)");
                    if (schema.Tables.Count > 5) break; // Limit output
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"   ✗ Schema extraction failed: {ex.Message}");
            }
            
            Console.WriteLine();
            
            // Test 5: Simple Query Test
            Console.WriteLine("5. Testing Query Execution...");
            if (connectionSuccessful)
            {
                try
                {
                    var queryResult = await dbService.ExecuteQueryAsync(
                        "SELECT COUNT(*) as TableCount FROM INFORMATION_SCHEMA.TABLES", 
                        workingConnectionString, 
                        DatabaseType.Dbisam);
                    
                    Console.WriteLine($"   ✓ Query executed successfully!");
                    Console.WriteLine($"   ✓ Columns: {queryResult.Columns.Count}");
                    Console.WriteLine($"   ✓ Rows: {queryResult.Rows.Count}");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"   ✗ Query execution failed: {ex.Message}");
                    Console.WriteLine($"   ℹ This is expected if DBISAM doesn't support INFORMATION_SCHEMA");
                }
            }
            
            Console.WriteLine();
            Console.WriteLine("=== Test Complete ===");
        }
    }
}