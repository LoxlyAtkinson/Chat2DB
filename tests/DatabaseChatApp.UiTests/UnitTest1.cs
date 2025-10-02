using System;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace DatabaseChatApp.UiTests;

[Parallelizable(ParallelScope.Self)]
public class DatabaseChatTests : PageTest
{
    private static string ResolveBaseUrl()
    {
        return Environment.GetEnvironmentVariable("DatabaseChatApp_BASEURL")
               ?? TestContext.Parameters.Get("BaseUrl", "http://localhost:5175");
    }

    [Test]
    public async Task UserMessageDisplaysWithStubbedReply()
    {
        var baseUrl = ResolveBaseUrl();

        await Page.RouteAsync("**/api/chat", async route =>
        {
            await route.FulfillAsync(new RouteFulfillOptions
            {
                Status = 200,
                ContentType = "application/json",
                Body = "{\"reply\":\"Stubbed database answer\"}"
            });
        });

        await Page.GotoAsync($"{baseUrl}/chat");
        await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);

        const string prompt = "Show me all users";
        
        // Use the correct selector for the chat input field
        var chatInput = Page.Locator("form input[placeholder*='Ask']").First;
        await chatInput.FillAsync(prompt);
        
        // Click the send button
        var sendButton = Page.Locator("form button[type='submit']").First;
        await sendButton.ClickAsync();

        // Wait for messages to appear and verify content
        await Page.WaitForTimeoutAsync(2000); // Allow time for message to appear
        
        var userMessage = Page.Locator("article:has-text('You')").First;
        await Expect(userMessage).ToContainTextAsync(prompt);
        
        var botMessage = Page.Locator("article:has-text('Assistant')").First;  
        await Expect(botMessage).ToContainTextAsync("Stubbed database answer");
    }
}
