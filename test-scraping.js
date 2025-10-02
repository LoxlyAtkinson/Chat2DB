const { chromium } = require('playwright');

(async () => {
  console.log('Starting Playwright web scraping test...');
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });
  
  const page = await context.newPage();
  
  try {
    // Test 1: Basic content scraping
    console.log('Test 1: Basic content scraping from example.com...');
    await page.goto('https://example.com');
    
    const pageData = await page.evaluate(() => {
      return {
        title: document.title,
        heading: document.querySelector('h1')?.textContent,
        links: Array.from(document.querySelectorAll('a')).map(a => ({
          text: a.textContent.trim(),
          href: a.href
        })),
        paragraphs: Array.from(document.querySelectorAll('p')).map(p => p.textContent.trim())
      };
    });
    
    console.log('Scraped data from example.com:', JSON.stringify(pageData, null, 2));
    
    // Test 2: Dynamic content scraping
    console.log('Test 2: Dynamic content scraping from httpbin.org...');
    await page.goto('https://httpbin.org/headers');
    
    const apiResponse = await page.evaluate(() => {
      const preElement = document.querySelector('pre');
      if (preElement) {
        try {
          return JSON.parse(preElement.textContent);
        } catch {
          return preElement.textContent;
        }
      }
      return null;
    });
    
    console.log('API response data:', apiResponse);
    
    // Test 3: Multiple element scraping
    console.log('Test 3: GitHub trending scraping...');
    await page.goto('https://github.com/trending');
    
    // Wait for content to load
    await page.waitForSelector('article', { timeout: 10000 });
    
    const trendingRepos = await page.evaluate(() => {
      const articles = Array.from(document.querySelectorAll('article'));
      return articles.slice(0, 5).map(article => {
        const titleElement = article.querySelector('h2 a');
        const descElement = article.querySelector('p');
        const starsElement = article.querySelector('a[href*="/stargazers"]');
        
        return {
          title: titleElement?.textContent?.trim() || 'No title',
          description: descElement?.textContent?.trim() || 'No description',
          stars: starsElement?.textContent?.trim() || '0',
          url: titleElement?.href || ''
        };
      });
    });
    
    console.log('Top 5 trending repositories:');
    trendingRepos.forEach((repo, index) => {
      console.log(`${index + 1}. ${repo.title}`);
      console.log(`   Description: ${repo.description}`);
      console.log(`   Stars: ${repo.stars}`);
      console.log(`   URL: ${repo.url}\n`);
    });
    
    // Test 4: Data extraction with custom selectors
    console.log('Test 4: News headlines scraping...');
    await page.goto('https://news.ycombinator.com');
    
    const newsData = await page.evaluate(() => {
      const stories = Array.from(document.querySelectorAll('.athing')).slice(0, 3);
      return stories.map(story => {
        const titleLink = story.querySelector('.titleline > a');
        const scoreElement = story.nextElementSibling?.querySelector('.score');
        const commentsLink = story.nextElementSibling?.querySelector('a[href*="item?id="]');
        
        return {
          title: titleLink?.textContent || 'No title',
          url: titleLink?.href || '',
          score: scoreElement?.textContent || '0 points',
          comments: commentsLink?.textContent || '0 comments'
        };
      });
    });
    
    console.log('Top 3 Hacker News stories:');
    newsData.forEach((story, index) => {
      console.log(`${index + 1}. ${story.title}`);
      console.log(`   Score: ${story.score}`);
      console.log(`   Comments: ${story.comments}`);
      console.log(`   URL: ${story.url}\n`);
    });
    
    console.log('All web scraping tests completed successfully!');
    
  } catch (error) {
    console.error('Scraping test failed:', error.message);
  } finally {
    await browser.close();
  }
})();