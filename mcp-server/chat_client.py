#!/usr/bin/env python3
"""
Simple chat client for database queries
"""

import requests
import json


def chat_with_ollama(prompt):
    """Send prompt to local Ollama"""
    response = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": "llama3.1:8b",
            "prompt": prompt,
            "stream": False
        }
    )
    return response.json()["response"]


def main():
    print("🤖 Local Database Chat Ready!")
    print("Type 'quit' to exit")
    print("Example: 'Show me all users' or 'How many users are there?'")
    print("-" * 50)
    
    while True:
        user_input = input("\n👤 You: ")
        
        if user_input.lower() in ['quit', 'exit', 'bye']:
            print("👋 Goodbye!")
            break
            
        # Simple prompt to convert natural language to SQL
        sql_prompt = f"""
        Convert this natural language query to SQL for a table called 'users' with columns: id, name, email, age
        
        Query: {user_input}
        
        Respond only with the SQL query, nothing else.
        """
        
        print("🤖 Thinking...")
        sql_query = chat_with_ollama(sql_prompt)
        print(f"🔍 SQL: {sql_query}")
        
        # For demo, just show the generated SQL
        # In a real implementation, you'd execute this via MCP
        print("✅ Query generated! (In full version, this would execute and show results)")


if __name__ == "__main__":
    main()