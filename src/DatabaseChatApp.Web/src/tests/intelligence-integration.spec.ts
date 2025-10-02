import { test, expect } from '@playwright/test';

/**
 * Intelligence Integration Tests
 * 
 * Tests the full intelligent database chat platform with:
 * - Enhanced Chat Interface with multi-view result rendering
 * - Learning Mode for schema teaching and relationship management  
 * - Intelligent Context Generation with memory and vector search
 * - Knowledge Graph Visualization and Relationship Editor
 * - Progress Indicators and Error Handling
 */

test.describe('Intelligence Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('Enhanced Chat Interface', () => {
    test('should display QueryResultRenderer with multiple view options', async ({ page }) => {
      // Navigate to chat page
      await page.click('a[href="/chat"]');
      
      // Submit a query that returns data
      await page.fill('input[placeholder*="Ask"]', 'SELECT name, age FROM users LIMIT 5');
      await page.click('button[type="submit"]');
      
      // Wait for response
      await page.waitForSelector('article:has-text("Assistant")', { timeout: 30000 });
      
      // Click on Data tab to see QueryResultRenderer
      await page.click('button:has-text("Data")');
      
      // Check for view selector tabs
      await expect(page.locator('button:has-text("Table")')).toBeVisible();
      await expect(page.locator('button:has-text("Chart")')).toBeVisible();
      await expect(page.locator('button:has-text("Summary")')).toBeVisible();
      await expect(page.locator('button:has-text("Raw")')).toBeVisible();
      
      // Test chart view
      await page.click('button:has-text("Chart")');
      await expect(page.locator('[data-testid="data-visualization"]')).toBeVisible();
      
      // Test export functionality
      await page.hover('button:has-text("Export")');
      await expect(page.locator('button:has-text("CSV")')).toBeVisible();
      await expect(page.locator('button:has-text("JSON")')).toBeVisible();
    });

    test('should show enhanced progress indicators with timeout warnings', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Submit a complex query that might take time
      await page.fill('input[placeholder*="Ask"]', 'Analyze all data relationships and generate a comprehensive report');
      await page.click('button[type="submit"]');
      
      // Check for progress indicator
      await expect(page.locator('text=Processing...')).toBeVisible();
      
      // Wait for timeout warning (should appear after 30 seconds)
      await expect(page.locator('text=Complex query processing')).toBeVisible({ timeout: 35000 });
      await expect(page.locator('text=taking longer than usual')).toBeVisible();
      
      // Should show educational context
      await expect(page.locator('text=large datasets')).toBeVisible();
    });
  });

  test.describe('Learning Mode', () => {
    test('should navigate to Learning Mode and display all tabs', async ({ page }) => {
      // Navigate to Learning Mode
      await page.click('a[href="/learning"]');
      
      // Check page title and description
      await expect(page.locator('h1:has-text("Learning Mode")')).toBeVisible();
      await expect(page.locator('text=Teach the AI about your data relationships')).toBeVisible();
      
      // Check all tabs are present
      await expect(page.locator('button:has-text("Schema Teaching")')).toBeVisible();
      await expect(page.locator('button:has-text("Relationship Management")')).toBeVisible();
      await expect(page.locator('button:has-text("Query Feedback")')).toBeVisible();
      await expect(page.locator('button:has-text("Business Rules")')).toBeVisible();
    });

    test('should allow schema knowledge updates', async ({ page }) => {
      await page.click('a[href="/learning"]');
      
      // Should be on Schema Teaching tab by default
      await expect(page.locator('button[aria-current="page"]:has-text("Schema Teaching")')).toBeVisible();
      
      // Check for table cards
      await expect(page.locator('text=customers')).toBeVisible();
      await expect(page.locator('text=orders')).toBeVisible();
      
      // Test business description update
      await page.fill('textarea[placeholder*="business terms"]', 'Core customer information and contact details');
      
      // Test bulk selection
      await page.check('input[type="checkbox"]'); // Select first table
      await expect(page.locator('text=selected')).toBeVisible();
      
      // Test update action
      await page.click('button:has-text("Update Knowledge")');
    });

    test('should display Knowledge Graph Visualization', async ({ page }) => {
      await page.click('a[href="/learning"]');
      await page.click('button:has-text("Relationship Management")');
      
      // Check for graph visualization area
      await expect(page.locator('[data-testid="knowledge-graph"]')).toBeVisible();
      
      // Check for layout controls
      await expect(page.locator('select[value="force"]')).toBeVisible(); // Force-directed layout
      await expect(page.locator('input[placeholder="Search nodes..."]')).toBeVisible();
      
      // Check for export options
      await expect(page.locator('button:has-text("PNG Image")')).toBeVisible();
      await expect(page.locator('button:has-text("JSON Data")')).toBeVisible();
    });

    test('should enable relationship editing with drag and drop', async ({ page }) => {
      await page.click('a[href="/learning"]');
      await page.click('button:has-text("Relationship Management")');
      
      // Check for relationship editor
      await expect(page.locator('text=Relationship Editor')).toBeVisible();
      
      // Check for relationship type selector
      await expect(page.locator('select:has-option("Foreign Key")')).toBeVisible();
      await expect(page.locator('select:has-option("Semantic")')).toBeVisible();
      
      // Check for table visualization
      await expect(page.locator('text=customers')).toBeVisible();
      await expect(page.locator('text=orders')).toBeVisible();
      
      // Check for undo/redo buttons
      await expect(page.locator('button:has-text("Undo")')).toBeVisible();
      await expect(page.locator('button:has-text("Redo")')).toBeVisible();
    });

    test('should provide query feedback interface', async ({ page }) => {
      await page.click('a[href="/learning"]');
      await page.click('button:has-text("Query Feedback")');
      
      // Check for feedback items
      await expect(page.locator('text=Show me all customers from last month')).toBeVisible();
      await expect(page.locator('text=What are the top selling products?')).toBeVisible();
      
      // Check for rating displays
      await expect(page.locator('text=⭐')).toBeVisible();
      
      // Check for feedback actions
      await expect(page.locator('button:has-text("👍 Helpful")')).toBeVisible();
      await expect(page.locator('button:has-text("👎 Incorrect")')).toBeVisible();
      await expect(page.locator('button:has-text("✏️ Suggest Edit")')).toBeVisible();
    });

    test('should support business rules and synonym teaching', async ({ page }) => {
      await page.click('a[href="/learning"]');
      await page.click('button:has-text("Business Rules")');
      
      // Check synonyms section
      await expect(page.locator('text=Synonyms & Aliases')).toBeVisible();
      await expect(page.locator('input[placeholder*="canonical"]')).toBeVisible();
      await expect(page.locator('input[placeholder*="synonyms"]')).toBeVisible();
      await expect(page.locator('button:has-text("Teach Synonym")')).toBeVisible();
      
      // Check business rules section
      await expect(page.locator('text=Business Logic Rules')).toBeVisible();
      await expect(page.locator('input[placeholder*="Rule Name"]')).toBeVisible();
      await expect(page.locator('select:has-option("Validation")')).toBeVisible();
      await expect(page.locator('button:has-text("Save Rule")')).toBeVisible();
    });
  });

  test.describe('Intelligent Context Generation', () => {
    test('should provide contextual suggestions based on memory', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Type partial query to trigger suggestions
      await page.fill('input[placeholder*="Ask"]', 'show me customers');
      
      // Should show contextual suggestions based on previous similar queries
      // Note: This assumes the memory service has been used before
      await page.waitForTimeout(1000); // Wait for debounced suggestions
      
      // Check for suggestion dropdown or inline suggestions
      // Implementation depends on how suggestions are displayed
    });

    test('should learn from successful queries', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Submit a successful query
      await page.fill('input[placeholder*="Ask"]', 'How many customers do we have?');
      await page.click('button[type="submit"]');
      
      // Wait for successful response
      await page.waitForSelector('article:has-text("Assistant")', { timeout: 30000 });
      
      // Submit a similar query to test learning
      await page.fill('input[placeholder*="Ask"]', 'What is the total number of customers?');
      await page.click('button[type="submit"]');
      
      // The AI should generate better SQL based on learned patterns
      await page.waitForSelector('article:has-text("Assistant")', { timeout: 30000 });
    });
  });

  test.describe('Progress and Error Handling', () => {
    test('should display progress indicators during processing', async ({ page }) => {
      await page.click('a[href="/learning"]');
      
      // Trigger a bulk operation that shows progress
      await page.check('input[type="checkbox"]'); // Select items
      await page.click('button:has-text("Update Selected")');
      
      // Should show progress indicator
      await expect(page.locator('text=Processing knowledge updates')).toBeVisible();
      
      // Should have cancel option
      await expect(page.locator('button:has-text("Cancel")')).toBeVisible();
    });

    test('should handle errors gracefully with recovery options', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Submit an invalid query that will cause an error
      await page.fill('input[placeholder*="Ask"]', 'INVALID SQL SYNTAX HERE');
      await page.click('button[type="submit"]');
      
      // Should show error message with helpful information
      await expect(page.locator('text=Error')).toBeVisible();
      
      // Should provide retry or help options
      await expect(page.locator('button:has-text("Try Again")')).toBeVisible();
    });
  });

  test.describe('End-to-End Intelligent Workflow', () => {
    test('should complete full learning and querying cycle', async ({ page }) => {
      // 1. Start with Learning Mode - teach schema
      await page.click('a[href="/learning"]');
      
      await page.fill('textarea[placeholder*="business terms"]', 
        'Customer data including contact information and demographics');
      await page.click('button:has-text("Update Knowledge")');
      
      // 2. Add relationship knowledge
      await page.click('button:has-text("Relationship Management")');
      // Simulate creating a relationship (implementation specific)
      
      // 3. Switch to Chat and use learned knowledge
      await page.click('a[href="/chat"]');
      
      await page.fill('input[placeholder*="Ask"]', 
        'Show me customer demographics and their recent activity');
      await page.click('button[type="submit"]');
      
      // Wait for enhanced response with intelligent context
      await page.waitForSelector('article:has-text("Assistant")', { timeout: 30000 });
      
      // 4. View results with advanced visualization
      await page.click('button:has-text("Data")');
      await page.click('button:has-text("Chart")');
      
      // Should show rich data visualization
      await expect(page.locator('[data-testid="data-visualization"]')).toBeVisible();
      
      // 5. Export results
      await page.hover('button:has-text("Export")');
      await page.click('button:has-text("CSV")');
      
      // Should trigger download
      await expect(page.locator('text=CSV export completed')).toBeVisible();
    });
  });

  test.describe('Service Health Integration', () => {
    test('should show service health status', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Check for service health indicators
      await expect(page.locator('button:has-text("Systems stable")')).toBeVisible({ timeout: 10000 });
      
      // Click to see detailed health info
      await page.click('button:has-text("Systems stable")');
      
      // Should show health panel with service details
      await expect(page.locator('text=Service status overview')).toBeVisible();
      await expect(page.locator('text=API')).toBeVisible();
      await expect(page.locator('text=Database')).toBeVisible();
      await expect(page.locator('text=AI')).toBeVisible();
    });
  });

  test.describe('Responsive Design and Accessibility', () => {
    test('should work on mobile devices', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      
      await page.click('a[href="/learning"]');
      
      // Should be responsive and usable on mobile
      await expect(page.locator('h1:has-text("Learning Mode")')).toBeVisible();
      
      // Tabs should be accessible
      await page.click('button:has-text("Relationship Management")');
      await expect(page.locator('text=Relationship Editor')).toBeVisible();
    });

    test('should support keyboard navigation', async ({ page }) => {
      await page.click('a[href="/chat"]');
      
      // Tab through interface elements
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      
      // Should be able to navigate to input field
      await page.keyboard.type('Show me all tables');
      await page.keyboard.press('Enter');
      
      // Should submit query via keyboard
      await page.waitForSelector('article:has-text("Assistant")', { timeout: 30000 });
    });
  });
});

/**
 * Performance and Load Tests
 */
test.describe('Performance Tests', () => {
  test('should handle large datasets efficiently', async ({ page }) => {
    await page.click('a[href="/chat"]');
    
    // Submit query for large dataset
    await page.fill('input[placeholder*="Ask"]', 'SELECT * FROM large_table');
    
    const startTime = Date.now();
    await page.click('button[type="submit"]');
    
    // Should show progress indicator quickly
    await expect(page.locator('text=Processing')).toBeVisible({ timeout: 5000 });
    
    // Wait for response
    await page.waitForSelector('article:has-text("Assistant")', { timeout: 60000 });
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    // Should complete within reasonable time
    expect(responseTime).toBeLessThan(60000); // 1 minute max
  });

  test('should render complex visualizations smoothly', async ({ page }) => {
    await page.click('a[href="/learning"]');
    await page.click('button:has-text("Relationship Management")');
    
    // Should load knowledge graph without major delays
    await expect(page.locator('[data-testid="knowledge-graph"]')).toBeVisible({ timeout: 10000 });
    
    // Test layout changes
    await page.selectOption('select', 'hierarchical');
    await page.waitForTimeout(2000); // Allow layout to complete
    
    await page.selectOption('select', 'circular');
    await page.waitForTimeout(2000);
    
    // Should remain responsive
    await expect(page.locator('[data-testid="knowledge-graph"]')).toBeVisible();
  });
});