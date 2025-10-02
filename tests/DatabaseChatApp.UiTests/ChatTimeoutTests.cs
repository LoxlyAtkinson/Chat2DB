using System;
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace DatabaseChatApp.UiTests;

[Parallelizable(ParallelScope.Self)]
public class ChatTimeoutTests : PageTest
{
    private static string ResolveBaseUrl()
    {
        return Environment.GetEnvironmentVariable("DatabaseChatApp_BASEURL")
               ?? TestContext.Parameters.Get("BaseUrl", "http://localhost:5175");
    }

    private async Task PrepareAsync()
    {
        await Page.WaitForSelectorAsync("input[type='text']");
    }

    [Test]
    public async Task ChatTimeoutWarning_ShowsAfter30Seconds()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await Task.Delay(45000);
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 200,
                ContentType = "application/json",
                Body = "{\"reply\":\"Response after long delay\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        await Page.FillAsync("input[type='text']", "Show me all users");
        await Page.ClickAsync("button[type=submit]");

        await Expect(Page.Locator("text=Processing"))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 2000 });

        await Expect(Page.Locator("text=Still processing your request"))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 35000 });

        await Expect(Page.Locator("text=Complex queries can take up to 3 minutes"))
            .ToBeVisibleAsync();
        await Expect(Page.Locator("text=Elapsed time"))
            .ToBeVisibleAsync();
    }

    [Test]
    public async Task ChatTimeout_ShowsUserFriendlyErrorMessage()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 408,
                ContentType = "application/json",
                Body = "{\"message\":\"Request timed out after 180 seconds\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        await Page.FillAsync("input[type='text']", "Show me all users");
        await Page.ClickAsync("button[type=submit]");

        await Expect(Page.Locator("text=Request timed out"))
            .ToBeVisibleAsync();
        await Expect(Page.Locator("text=The AI model is taking longer than expected"))
            .ToBeVisibleAsync();
    }

    [Test]
    public async Task ChatError_ShowsSpecificErrorMessages()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 500,
                ContentType = "application/json",
                Body = "{\"message\":\"Failed to communicate with Ollama: connection refused\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        await Page.FillAsync("input[type='text']", "Test message");
        await Page.ClickAsync("button[type=submit]");

        await Expect(Page.Locator("text=Ollama AI service issue"))
            .ToBeVisibleAsync();
        await Expect(Page.Locator("text=ensure Ollama is running"))
            .ToBeVisibleAsync();
    }

    [Test]
    public async Task ChatLoadingState_DisablesInputAndShowsSpinner()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await Task.Delay(5000);
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 200,
                ContentType = "application/json",
                Body = "{\"reply\":\"Test response\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        var inputField = Page.Locator("input[type='text']");
        var submitButton = Page.Locator("button[type=submit]");

        await inputField.FillAsync("Test message");
        await submitButton.ClickAsync();

        await Expect(inputField).ToBeDisabledAsync();
        await Expect(submitButton).ToBeDisabledAsync();
        await Expect(Page.Locator(".animate-spin, .animate-pulse"))
            .ToBeVisibleAsync();

        await Expect(Page.Locator("text=Test response"))
            .ToBeVisibleAsync();

        await Expect(inputField).ToBeEnabledAsync();
        await Expect(submitButton).ToBeEnabledAsync();
    }

    [Test]
    public async Task UserExperience_PreventsFrustrationAndAbandonment()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await Task.Delay(90000);
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 200,
                ContentType = "application/json",
                Body = "{\"reply\":\"Complex query completed successfully\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        await Page.FillAsync("input[type='text']", "Analyze historical data");
        await Page.ClickAsync("button[type=submit]");

        await Expect(Page.Locator("text=Processing"))
            .ToBeVisibleAsync();
        await Expect(Page.Locator("text=Still processing your request"))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 35000 });
        await Expect(Page.Locator("text=Complex queries can take up to 3 minutes"))
            .ToBeVisibleAsync();
    }
}
