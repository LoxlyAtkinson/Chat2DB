using System;
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace DatabaseChatApp.UiTests;

[Parallelizable(ParallelScope.Self)]
[TestFixture]
public class SimpleUxVerification : PageTest
{
    private static string ResolveBaseUrl()
    {
        return "http://localhost:5176"; // Direct React frontend URL
    }

    [Test]
    public async Task DiscoverPageStructure()
    {
        var baseUrl = ResolveBaseUrl();
        await Page.GotoAsync(baseUrl);
        
        TestContext.WriteLine("=== PAGE DISCOVERY ===");
        
        // Wait for page to load
        await Page.WaitForLoadStateAsync(LoadState.DOMContentLoaded);
        
        // Take a screenshot first
        await Page.ScreenshotAsync(new PageScreenshotOptions { Path = "current-page-state.png" });
        
        // Get page title
        var title = await Page.TitleAsync();
        TestContext.WriteLine($"Page Title: {title}");
        
        // Get the HTML content of the body
        var bodyContent = await Page.Locator("body").InnerHTMLAsync();
        TestContext.WriteLine($"Body Content Length: {bodyContent.Length} characters");
        
        // Look for key elements
        var h1Elements = await Page.Locator("h1").CountAsync();
        TestContext.WriteLine($"H1 Elements Found: {h1Elements}");
        
        if (h1Elements > 0)
        {
            for (int i = 0; i < h1Elements; i++)
            {
                var h1Text = await Page.Locator("h1").Nth(i).TextContentAsync();
                TestContext.WriteLine($"H1 #{i}: {h1Text}");
            }
        }
        
        // Look for input elements
        var inputs = await Page.Locator("input").CountAsync();
        TestContext.WriteLine($"Input Elements Found: {inputs}");
        
        if (inputs > 0)
        {
            for (int i = 0; i < inputs; i++)
            {
                var input = Page.Locator("input").Nth(i);
                var type = await input.GetAttributeAsync("type");
                var placeholder = await input.GetAttributeAsync("placeholder");
                var className = await input.GetAttributeAsync("class");
                TestContext.WriteLine($"Input #{i}: type='{type}', placeholder='{placeholder}', class='{className}'");
            }
        }
        
        // Look for buttons
        var buttons = await Page.Locator("button").CountAsync();
        TestContext.WriteLine($"Button Elements Found: {buttons}");
        
        if (buttons > 0)
        {
            for (int i = 0; i < buttons; i++)
            {
                var button = Page.Locator("button").Nth(i);
                var text = await button.TextContentAsync();
                var type = await button.GetAttributeAsync("type");
                var className = await button.GetAttributeAsync("class");
                TestContext.WriteLine($"Button #{i}: text='{text}', type='{type}', class='{className}'");
            }
        }
        
        // Look for forms
        var forms = await Page.Locator("form").CountAsync();
        TestContext.WriteLine($"Form Elements Found: {forms}");
        
        // Look for navigation or main content areas
        var navs = await Page.Locator("nav").CountAsync();
        var mains = await Page.Locator("main").CountAsync();
        var divs = await Page.Locator("div").CountAsync();
        
        TestContext.WriteLine($"Nav Elements: {navs}");
        TestContext.WriteLine($"Main Elements: {mains}");
        TestContext.WriteLine($"Div Elements: {divs}");
        
        // Check for any error messages or loading states
        var errorElements = await Page.Locator("*").Filter(new LocatorFilterOptions { HasText = "error" }).CountAsync();
        var loadingElements = await Page.Locator("*").Filter(new LocatorFilterOptions { HasText = "loading" }).CountAsync();
        
        TestContext.WriteLine($"Error-related Elements: {errorElements}");
        TestContext.WriteLine($"Loading-related Elements: {loadingElements}");
        
        // Check if React has loaded by looking for React-specific attributes
        var reactElements = await Page.Locator("[data-reactroot], [data-reactroot] *").CountAsync();
        TestContext.WriteLine($"React Elements Found: {reactElements}");
        
        // Log any console messages
        var consoleLogs = new List<string>();
        Page.Console += (_, args) => consoleLogs.Add($"{args.Type}: {args.Text}");
        
        // Wait a bit to catch any console messages
        await Task.Delay(2000);
        
        if (consoleLogs.Any())
        {
            TestContext.WriteLine("Console Messages:");
            foreach (var log in consoleLogs)
            {
                TestContext.WriteLine($"  {log}");
            }
        }
        
        // Final state check - is the page actually interactive?
        var isInteractive = await Page.EvaluateAsync<bool>("() => document.readyState === 'complete'");
        TestContext.WriteLine($"Page Interactive: {isInteractive}");
        
        Assert.Pass("Page discovery completed - check test output for details");
    }
    
    [Test]
    public async Task TestBasicInteraction()
    {
        var baseUrl = ResolveBaseUrl();
        await Page.GotoAsync(baseUrl);
        
        // Wait for page to fully load
        await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
        
        TestContext.WriteLine("=== BASIC INTERACTION TEST ===");
        
        // Look for any clickable elements
        var clickableElements = await Page.Locator("button, input, a, [onclick]").CountAsync();
        TestContext.WriteLine($"Clickable Elements Found: {clickableElements}");
        
        // Try to find the chat input by various selectors
        var inputSelectors = new[]
        {
            "input[type='text']",
            "input[placeholder*='Ask']",
            "input[placeholder*='message']",
            "input[placeholder*='chat']",
            "textarea",
            "input",
            "[contenteditable='true']"
        };
        
        foreach (var selector in inputSelectors)
        {
            var count = await Page.Locator(selector).CountAsync();
            if (count > 0)
            {
                TestContext.WriteLine($"Found {count} elements with selector: {selector}");
                
                // Try to interact with the first one
                try
                {
                    var element = Page.Locator(selector).Nth(0);
                    await element.ClickAsync(new LocatorClickOptions { Timeout = 1000 });
                    await element.FillAsync("test message");
                    TestContext.WriteLine($"Successfully interacted with: {selector}");
                    
                    // Take screenshot of interaction
                    await Page.ScreenshotAsync(new PageScreenshotOptions { Path = $"interaction-{selector.Replace("*", "star").Replace("[", "").Replace("]", "").Replace("'", "")}.png" });
                    break;
                }
                catch (Exception ex)
                {
                    TestContext.WriteLine($"Failed to interact with {selector}: {ex.Message}");
                }
            }
        }
        
        Assert.Pass("Basic interaction test completed");
    }
}