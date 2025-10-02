# Local SQL Server Setup

These scripts provision the `ChatDbDev` SQL Server database used for development.

## 1. Install LocalDB (if needed)

Install **SQL Server Express LocalDB** from https://aka.ms/sqllocaldb if `sqllocaldb` is not already on your PATH.

## 2. Create the database

```powershell
sqllocaldb create "MSSQLLocalDB" -s
sqlcmd -S "(localdb)\MSSQLLocalDB" -Q "CREATE DATABASE ChatDbDev"
```

## 3. Seed sample data

```powershell
sqlcmd -S "(localdb)\MSSQLLocalDB" -d ChatDbDev -Q @"
CREATE TABLE Users(
    Id INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Email NVARCHAR(200) NOT NULL,
    Age INT NULL
);

INSERT INTO Users(Name, Email, Age)
VALUES ('John Doe','john@example.com',30),
       ('Jane Smith','jane@example.com',27),
       ('Sam Carter','sam@example.com',35);
"@
```

Add more tables/rows as needed so schema discovery has data to work with.

## 4. Connection string

The project expects `ConnectionStrings:SqlServer` in user secrets (already configured) or environment variables:

```
Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;MultipleActiveResultSets=true
```

If you use Azure SQL instead, replace the connection string with your hosted database credentials.