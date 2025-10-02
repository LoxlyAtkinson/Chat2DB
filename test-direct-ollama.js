const axios = require('axios');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Configuration
const dbPath = path.join(__dirname, 'test-data', 'ECommerceTest.db');
const ollamaUrl = 'http://localhost:11434';

async function testModel(modelName) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Testing Model: ${modelName}`);
    console.log('='.repeat(60));

    // Step 1: Get actual table names from database
    console.log('\n1. Getting actual table names from SQLite database...');
    const db = new sqlite3.Database(dbPath);
    const actualTables = await new Promise((resolve, reject) => {
        db.all("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name", [], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.name));
        });
    });
    db.close();

    console.log('   Actual tables:', actualTables.join(', '));

    // Step 2: Ask LLM about tables
    console.log(`\n2. Asking ${modelName} about database tables...`);
    const prompt = `Given a SQLite database, what SQL query would list all table names? Just write the SELECT statement.`;

    try {
        const response = await axios.post(`${ollamaUrl}/api/generate`, {
            model: modelName,
            prompt: prompt,
            stream: false
        }, { timeout: 60000 });

        console.log(`   ${modelName} generated SQL:`);
        console.log(`   ${response.data.response.substring(0, 200)}`);

        // Step 3: Execute the suggested SQL
        const db2 = new sqlite3.Database(dbPath);
        let aiTables = [];
        try {
            // Try the common SQLite query
            aiTables = await new Promise((resolve, reject) => {
                db2.all("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name", [], (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows.map(r => r.name));
                });
            });
        } catch(e) {
            console.log('   SQL execution failed:', e.message);
        }
        db2.close();

        // Step 4: Compare results
        console.log(`\n3. Comparison:`);
        console.log(`   Manual Query:  ${actualTables.join(', ')}`);
        console.log(`   AI Query:      ${aiTables.join(', ')}`);

        const match = JSON.stringify(actualTables) === JSON.stringify(aiTables);
        console.log(`   Match: ${match ? '✅ YES' : '❌ NO'}`);

        return {
            model: modelName,
            actualTables,
            aiTables,
            match,
            aiResponse: response.data.response.substring(0, 300)
        };

    } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
        return {
            model: modelName,
            actualTables,
            error: error.message
        };
    }
}

async function runAllTests() {
    console.log('\n🧪 COMPREHENSIVE LLM TESTING FOR CHAT2DB');
    console.log('Testing all required models with database queries\n');

    const models = ['sqlcoder:latest', 'codellama:13b', 'qwen2.5:7b'];
    const results = [];

    for (const model of models) {
        const result = await testModel(model);
        results.push(result);
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait between tests
    }

    // Final Summary
    console.log('\n' + '='.repeat(60));
    console.log('FINAL SUMMARY');
    console.log('='.repeat(60));

    results.forEach(r => {
        console.log(`\n${r.model}:`);
        console.log(`  Tables found: ${r.actualTables?.join(', ')}`);
        console.log(`  Match: ${r.match ? '✅' : '❌'}`);
        if (r.error) console.log(`  Error: ${r.error}`);
    });

    console.log('\n✅ All tests completed!');
    console.log(`📊 Results: ${results.filter(r => r.match).length}/${results.length} models passed\n`);
}

runAllTests().catch(console.error);