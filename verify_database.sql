-- Database verification queries for Chat2DB
-- Get table count
SELECT COUNT(*) as TableCount FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE';

-- List all tables
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME;

-- Check if Users table exists and get count
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL
BEGIN
    SELECT COUNT(*) as UserCount FROM Users;
    SELECT TOP 5 * FROM Users;
END
ELSE
BEGIN
    SELECT 'Users table does not exist' as Message;
END

-- Check if sample data exists
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL
BEGIN
    SELECT * FROM Users WHERE Email LIKE '%example.com%';
END