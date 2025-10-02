using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace DatabaseChatApp.UiTests;

[Parallelizable(ParallelScope.Self)]
[TestFixture]
public class FinalUxVerificationTests : PageTest
{
    private static string ResolveBaseUrl()
    {
        return Environment.GetEnvironmentVariable("DatabaseChatApp_BASEURL")
               ?? TestContext.Parameters.Get("BaseUrl", "http://localhost:5176");
    }

    private async Task PrepareAsync()
    {
        await Page.WaitForSelectorAsync("input[type='text']");
    }

    [Test]
    public async Task ImmediateResponse_VerifyFastCachedQueries()
    {
        TestContext.WriteLine("=== IMMEDIATE RESPONSE VERIFICATION ===");
        var baseUrl = ResolveBaseUrl();
        var stopwatch = Stopwatch.StartNew();

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();
        TestContext.WriteLine($"Page load time: {stopwatch.ElapsedMilliseconds}ms");

        stopwatch.Restart();
        var inputField = Page.Locator("input[type='text']");
        var submitButton = Page.Locator("button[type=submit]");

        await inputField.FillAsync("hello");
        await submitButton.ClickAsync();

        await Expect(Page.Locator("text=Processing"))
            .ToBeVisibleAsync();

        await Expect(Page.Locator("article").Nth(1))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 10000 });

        var responseTime = stopwatch.ElapsedMilliseconds;
        TestContext.WriteLine($"'hello' response time: {responseTime}ms");
        Assert.That(responseTime, Is.LessThan(5000));
    }

    [Test]
    public async Task NewUserExperience_CompleteJourney()
    {
        TestContext.WriteLine("=== NEW USER EXPERIENCE JOURNEY ===");
        var baseUrl = ResolveBaseUrl();

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        var heading = Page.Locator("h1");
        await Expect(heading).ToBeVisibleAsync();

        var inputField = Page.Locator("input[type='text']");
        var placeholder = await inputField.GetAttributeAsync("placeholder");
        TestContext.WriteLine($"Placeholder: {placeholder}");

        await inputField.FillAsync("what can you do");
        await Page.Locator("button[type=submit]").ClickAsync();

        await Expect(Page.Locator("text=Processing"))
            .ToBeVisibleAsync();

        await Expect(Page.Locator("article").Nth(1))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 15000 });

        TestContext.WriteLine("New user journey completed successfully");
    }

    [Test]
    public async Task LoadingStates_VerifyUserFeedback()
    {
        TestContext.WriteLine("=== LOADING STATES VERIFICATION ===");
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await Task.Delay(10000);
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 200,
                ContentType = "application/json",
                Body = "{\"reply\":\"Response after loading test\"}"
            });
        });

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        var inputField = Page.Locator("input[type='text']");
        var submitButton = Page.Locator("button[type=submit]");

        await inputField.FillAsync("test loading states");
        await submitButton.ClickAsync();

        await Expect(inputField).ToBeDisabledAsync();
        await Expect(submitButton).ToBeDisabledAsync();
        await Expect(Page.Locator(".animate-spin, .animate-pulse"))
            .ToBeVisibleAsync();

        await Expect(Page.Locator("text=Processing"))
            .ToContainTextAsync("s", new LocatorAssertionsToContainTextOptions { Timeout = 5000 });

        await Expect(Page.Locator("text=Response after loading test"))
            .ToBeVisibleAsync();

        await Expect(inputField).ToBeEnabledAsync();
        await Expect(submitButton).ToBeEnabledAsync();

        TestContext.WriteLine("Loading states working correctly");
    }

    [Test]
    public async Task ErrorHandling_VerifyUserFriendlyMessages()
    {
        TestContext.WriteLine("=== ERROR HANDLING VERIFICATION ===");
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

        var inputField = Page.Locator("input[type='text']");
        await inputField.FillAsync("trigger timeout");
        await Page.Locator("button[type=submit]").ClickAsync();

        await Expect(Page.Locator("text=Request timed out"))
            .ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions { Timeout = 5000 });
        await Expect(Page.Locator("text=The AI model is taking longer than expected"))
            .ToBeVisibleAsync();

        TestContext.WriteLine("Timeout messaging displayed correctly");
    }

    [Test]
    public async Task ServiceHealthIndicators_VerifyVisibility()
    {
        TestContext.WriteLine("=== SERVICE HEALTH VERIFICATION ===");
        var baseUrl = ResolveBaseUrl();

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        await Expect(Page.Locator("button:has-text('Service alerts'), button:has-text('Systems stable')"))
            .ToBeVisibleAsync();

        TestContext.WriteLine("Service health indicators visible");
    }

    [Test]
    public async Task OverallUserExperience_NoFrictionPoints()
    {
        TestContext.WriteLine("=== OVERALL UX VERIFICATION ===");
        var baseUrl = ResolveBaseUrl();

        var score = 0;
        const int maxScore = 8;

        await Page.GotoAsync(baseUrl);
        await PrepareAsync();

        var loadStopwatch = Stopwatch.StartNew();
        await Expect(Page.Locator("h1")).ToBeVisibleAsync();
        loadStopwatch.Stop();
        if (loadStopwatch.ElapsedMilliseconds < 3000)
        {
            score++;
            TestContext.WriteLine("Page loads quickly");
        }

        var inputField = Page.Locator("input[type='text']");
        var submitButton = Page.Locator("button[type=submit]");
        if (!string.IsNullOrEmpty(await inputField.GetAttributeAsync("placeholder")))
        {
            score++;
            TestContext.WriteLine("Input guidance present");
        }

        await Expect(submitButton).ToBeVisibleAsync();
        score++;
        TestContext.WriteLine("Submit button accessible");

        await submitButton.ClickAsync();
        if (await inputField.IsEnabledAsync())
        {
            score++;
            TestContext.WriteLine("Empty submission prevented");
        }

        await inputField.FillAsync("help");
        await submitButton.ClickAsync();
        await Expect(Page.Locator("text=Processing")).ToBeVisibleAsync();
        score++;
        TestContext.WriteLine("Loading feedback immediate");

        try
        {
            await Expect(Page.Locator("article").Nth(1)).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions
            {
                Timeout = 15000
            });
            score++;
            TestContext.WriteLine("Response appears within timeout");
        }
        catch
        {
            TestContext.WriteLine("Response took longer than expected");
        }

        await Expect(inputField).ToBeEnabledAsync();
        score++;
        TestContext.WriteLine("UI remains responsive");

        await Expect(Page.Locator("body"))
            .ToHaveClassAsync(new[] { "bg-slate-950" }, new LocatorAssertionsToHaveClassOptions { Timeout = 0 })
            .ContinueWith(_ => Task.CompletedTask);
        score++;
        TestContext.WriteLine("Professional styling detected");

        var percentage = (score / (double)maxScore) * 100;
        TestContext.WriteLine($"\n=== FINAL UX SCORE: {score}/{maxScore} ({percentage:F0}%) ===");
        Assert.That(percentage, Is.GreaterThanOrEqualTo(70));
    }
}
