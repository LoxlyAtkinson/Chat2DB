#!/usr/bin/env python3
"""
Simple Database MCP Server for Local LLM
"""

import asyncio
import json
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import Tool, TextContent
import sqlite3
import sys

# Create a simple server
server = Server("database-chat")

# Simple database for demo
DB_FILE = "demo.db"


def init_database():
    """Create a simple demo database"""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # Create sample table
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            age INTEGER
        )
        """
    )

    # Insert sample data
    cursor.execute("DELETE FROM users")  # Clear existing data
    sample_data = [
        (1, "John Doe", "john@example.com", 30),
        (2, "Jane Smith", "jane@example.com", 25),
        (3, "Bob Johnson", "bob@example.com", 35),
    ]
    cursor.executemany("INSERT INTO users VALUES (?, ?, ?, ?)", sample_data)

    conn.commit()
    conn.close()


@server.list_tools()
async def list_tools():
    """List available tools"""
    return [
        Tool(
            name="execute_sql",
            description="Execute a SQL query on the demo database",
            inputSchema={
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "SQL query to execute",
                    }
                },
                "required": ["query"],
            },
        ),
        Tool(
            name="get_schema",
            description="Get the database schema",
            inputSchema={"type": "object", "properties": {}},
        ),
    ]


@server.call_tool()
async def call_tool(name: str, arguments: dict):
    """Handle tool calls"""
    if name == "execute_sql":
        query = arguments.get("query", "")
        try:
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute(query)

            if query.strip().upper().startswith("SELECT"):
                results = cursor.fetchall()
                columns = [description[0] for description in cursor.description]
                conn.close()

                return [
                    TextContent(
                        type="text",
                        text=json.dumps(
                            {
                                "columns": columns,
                                "rows": results,
                                "count": len(results),
                            },
                            indent=2,
                        ),
                    )
                ]
            else:
                conn.commit()
                conn.close()
                return [
                    TextContent(
                        type="text",
                        text="Query executed successfully",
                    )
                ]

        except Exception as exc:
            return [
                TextContent(
                    type="text",
                    text=f"Error executing query: {exc}",
                )
            ]

    if name == "get_schema":
        try:
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute("SELECT sql FROM sqlite_master WHERE type='table';")
            schema = cursor.fetchall()
            conn.close()

            return [
                TextContent(
                    type="text",
                    text=json.dumps(
                        {"tables": [stmt[0] for stmt in schema if stmt[0]]},
                        indent=2,
                    ),
                )
            ]
        except Exception as exc:
            return [
                TextContent(
                    type="text",
                    text=f"Error getting schema: {exc}",
                )
            ]

    return [TextContent(type="text", text="Unknown tool")]


async def main():
    """Main function"""
    init_database()
    print("Database MCP Server starting...", file=sys.stderr, flush=True)
    print(f"Demo database created: {DB_FILE}", file=sys.stderr, flush=True)

    options = server.create_initialization_options()
    async with stdio_server() as (read_stream, write_stream):
        await server.run(read_stream, write_stream, options)


if __name__ == "__main__":
    asyncio.run(main())
