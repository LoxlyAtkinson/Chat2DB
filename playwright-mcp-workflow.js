const { spawn } = require("child_process");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class PlaywrightMCPClient {
  constructor() {
    this.process = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
  }

  async start() {
    if (this.process) {
      throw new Error("MCP process already started");
    }

    const dockerArgs = [
      "run",
      "--rm",
      "-i",
      "--add-host=host.docker.internal:host-gateway",
      "mcp/playwright",
      "--headless",
    ];

    this.process = spawn("docker", dockerArgs, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    this.process.stdout.on("data", (data) => {
      this.buffer += data.toString();
      const lines = this.buffer.split("\n");
      this.buffer = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const msg = JSON.parse(trimmed);
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            if (msg.error) {
              reject(new Error(msg.error.message || "Unknown MCP error"));
            } else {
              resolve(msg.result);
            }
          }
        } catch (err) {
          console.error("[mcp] Failed to parse JSON line", trimmed);
        }
      }
    });

    this.process.stderr.on("data", (data) => {
      const text = data.toString();
      if (text.trim()) {
        console.error("[mcp stderr]", text.trim());
      }
    });

    this.process.on("exit", (code, signal) => {
      if (code !== 0) {
        console.error(
          `[mcp] process exited with code ${code}${signal ? ` (signal ${signal})` : ""}`,
        );
      }
    });

    await sleep(2000);
  }

  async send(method, params = {}) {
    if (!this.process) {
      throw new Error("MCP process not started");
    }

    const id = this.nextId++;
    const payload = { jsonrpc: "2.0", id, method, params };

    const promise = new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout waiting for ${method}`));
        }
      }, 60000);
    });

    this.process.stdin.write(JSON.stringify(payload) + "\n");
    return promise;
  }

  stop() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}

function parseElements(snapshotText) {
  const elements = [];
  const lines = snapshotText.split("\n");
  const regex =
    /-\s+(?:'|")?([A-Za-z ]+?)(?:'|")?\s+"((?:\\"|[^"])*)"(?:\s+\[[^\]]+\])*\s+\[ref=([^\]]+)\](.*)/;
  for (const line of lines) {
    const match = line.match(regex);
    if (match) {
      const [, roleRaw, nameRaw, ref, rest] = match;
      elements.push({
        role: roleRaw.trim().toLowerCase(),
        name: nameRaw.replace(/\\"/g, '"').trim(),
        ref: ref.trim(),
        raw: line,
        meta: rest || "",
      });
    }
  }
  return elements;
}

function findElementRef(elements, { nameContains, nameEquals, role }) {
  const matches = elements.filter((el) => {
    const roleMatch = role ? el.role === role.toLowerCase() : true;
    const name = el.name.toLowerCase();
    const containsMatch = nameContains
      ? name.includes(nameContains.toLowerCase())
      : true;
    const equalsMatch = nameEquals ? name === nameEquals.toLowerCase() : true;
    return roleMatch && containsMatch && equalsMatch;
  });
  return matches.length ? matches[0] : null;
}

async function getSnapshotText(client) {
  const result = await client.send("tools/call", {
    name: "browser_snapshot",
    arguments: {},
  });
  return result?.content?.[0]?.text ?? "";
}

async function getAssistantResponse(client) {
  const evalResult = await client.send("tools/call", {
    name: "browser_evaluate",
    arguments: {
      function: `() => {
        const articles = Array.from(document.querySelectorAll('article'));
        const responses = [];
        for (const article of articles) {
          const headerSpan = article.querySelector('header span');
          if (!headerSpan) continue;
          const label = headerSpan.textContent?.trim();
          if (label !== 'Assistant') continue;
          const textParts = Array.from(article.querySelectorAll('p'))
            .map((p) => p.textContent || '')
            .map((s) => s.trim())
            .filter(Boolean);
          const sqlBlock = article.querySelector('pre');
          responses.push({
            text: textParts.join('\n').trim(),
            sql: sqlBlock?.textContent?.trim() || ''
          });
        }
        if (!responses.length) return null;
        return responses[responses.length - 1];
      }`,
    },
  });

  if (!evalResult || !Array.isArray(evalResult.content)) {
    return null;
  }
  const payload = evalResult.content[0]?.text;
  if (!payload) {
    return null;
  }
  try {
    return JSON.parse(payload);
  } catch {
    if (payload.startsWith("###")) {
      const jsonMatch = payload.match(/```json\n([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[1]);
        } catch {
          return null;
        }
      }
    }
    return null;
  }
}

async function enableNetworkCapture(client) {
  try {
    await client.send("tools/call", {
      name: "browser_evaluate",
      arguments: {
        function: () => {
          if (window.__networkCaptureInstalled) {
            return "network-capture-already-installed";
          }
          window.__networkCaptureInstalled = true;
          window.__networkLog = [];

          const clamp = (value, limit = 2048) => {
            if (value === undefined || value === null) {
              return "";
            }
            try {
              const text = String(value);
              return text.length > limit ? text.slice(0, limit) : text;
            } catch (err) {
              return "[unserializable]";
            }
          };

          const record = (entry) => {
            try {
              window.__networkLog.push(entry);
              if (window.__networkLog.length > 200) {
                window.__networkLog = window.__networkLog.slice(-200);
              }
            } catch (err) {
              console.warn("network capture record failed", err);
            }
          };

          const originalFetch = window.fetch && window.fetch.bind(window);
          if (originalFetch) {
            window.fetch = async (...args) => {
              const startedAt = Date.now();
              const input = args[0];
              const init = args[1] || {};
              const method =
                init.method ||
                (typeof input === "object" && input && input.method) ||
                "GET";
              const url =
                typeof input === "string"
                  ? input
                  : input && input.url
                    ? input.url
                    : "unknown";
              try {
                const response = await originalFetch(...args);
                let bodySnippet = "";
                try {
                  const clone = response.clone();
                  bodySnippet = clamp(await clone.text());
                } catch (err) {
                  const message =
                    err && err.message ? err.message : String(err);
                  bodySnippet = "failed to read body: " + message;
                }
                record({
                  type: "fetch",
                  url,
                  method,
                  status: response.status,
                  durationMs: Date.now() - startedAt,
                  bodySnippet,
                });
                return response;
              } catch (error) {
                const message =
                  error && error.message ? error.message : String(error);
                record({
                  type: "fetch-error",
                  url,
                  method,
                  error: message,
                  durationMs: Date.now() - startedAt,
                });
                throw error;
              }
            };
          }

          const OriginalXHR = window.XMLHttpRequest;
          if (OriginalXHR) {
            window.XMLHttpRequest = function () {
              const xhr = new OriginalXHR();
              const entry = {
                type: "xhr",
                url: "",
                method: "GET",
                status: null,
                durationMs: null,
                responseSnippet: "",
                error: null,
                requestBody: "",
                startedAt: null,
              };
              const originalOpen = xhr.open;
              xhr.open = function (method, url, ...rest) {
                entry.method = method;
                entry.url = url;
                return originalOpen.call(xhr, method, url, ...rest);
              };
              const originalSend = xhr.send;
              xhr.send = function (body) {
                entry.startedAt = Date.now();
                entry.requestBody =
                  typeof body === "string"
                    ? clamp(body, 1024)
                    : body
                      ? "[non-string body]"
                      : "";
                return originalSend.call(xhr, body);
              };
              xhr.addEventListener("loadend", () => {
                entry.status = xhr.status;
                entry.durationMs = entry.startedAt
                  ? Date.now() - entry.startedAt
                  : null;
                try {
                  entry.responseSnippet = clamp(xhr.responseText);
                } catch (err) {
                  const message =
                    err && err.message ? err.message : String(err);
                  entry.responseSnippet = "failed to read response: " + message;
                }
                record(Object.assign({}, entry));
              });
              xhr.addEventListener("error", () => {
                entry.error = "Network error";
                entry.durationMs = entry.startedAt
                  ? Date.now() - entry.startedAt
                  : null;
                record(Object.assign({}, entry));
              });
              return xhr;
            };
          }

          return "network-capture-installed";
        },
      },
    });
  } catch (error) {
    console.warn("Failed to install network capture", error);
  }
}
(async () => {
  const client = new PlaywrightMCPClient();
  const summary = {
    settingsStatus: "",
    connectionStatus: "",
    query: "SHOW TABLES",
    responseText: "",
    responseSql: "",
    responseTimeSeconds: null,
    networkRequests: [],
    networkCaptureError: null,
  };

  try {
    console.log("Starting Playwright MCP session...");
    await client.start();

    await client.send("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "codex-cli-automation", version: "1.0.0" },
    });

    console.log("Resizing browser viewport to desktop layout");
    await client.send("tools/call", {
      name: "browser_resize",
      arguments: { width: 1280, height: 900 },
    });

    console.log("Navigating to Chat2DB interface");
    await client.send("tools/call", {
      name: "browser_navigate",
      arguments: { url: "http://host.docker.internal:5176" },
    });
    await sleep(2000);

    await enableNetworkCapture(client);

    let snapshotText = await getSnapshotText(client);
    let elements = parseElements(snapshotText);
    const settingsNav = findElementRef(elements, {
      nameEquals: "settings",
      role: "link",
    });
    if (!settingsNav) {
      throw new Error("Could not locate Settings navigation link");
    }

    console.log("Opening Settings tab");
    await client.send("tools/call", {
      name: "browser_click",
      arguments: {
        element: "Settings tab",
        ref: settingsNav.ref,
      },
    });
    await sleep(2000);

    snapshotText = await getSnapshotText(client);
    elements = parseElements(snapshotText);

    const ollamaBtn = findElementRef(elements, {
      nameEquals: "ollama",
      role: "button",
    });
    const startOllamaBtn = findElementRef(elements, {
      nameContains: "start ollama",
      role: "button",
    });
    const testConnectionBtn = findElementRef(elements, {
      nameContains: "test connection",
      role: "button",
    });
    const saveSettingsBtn = findElementRef(elements, {
      nameContains: "save settings",
      role: "button",
    });

    if (!ollamaBtn) {
      throw new Error("Ollama provider button not found on Settings page");
    }

    console.log("Selecting Ollama as provider");
    await client.send("tools/call", {
      name: "browser_click",
      arguments: {
        element: "Ollama provider button",
        ref: ollamaBtn.ref,
      },
    });
    await sleep(1000);

    if (startOllamaBtn) {
      console.log("Activating Ollama service");
      await client.send("tools/call", {
        name: "browser_click",
        arguments: {
          element: "Start Ollama button",
          ref: startOllamaBtn.ref,
        },
      });
      await sleep(3000);
    } else {
      console.log(
        "Start Ollama button not present (service may already be running)",
      );
    }

    if (testConnectionBtn) {
      console.log("Testing Ollama connection");
      await client.send("tools/call", {
        name: "browser_click",
        arguments: {
          element: "Test Connection button",
          ref: testConnectionBtn.ref,
        },
      });
      await sleep(2000);
    }

    if (saveSettingsBtn) {
      console.log("Saving AI provider settings");
      await client.send("tools/call", {
        name: "browser_click",
        arguments: {
          element: "Save Settings button",
          ref: saveSettingsBtn.ref,
        },
      });
      await sleep(1500);
    }

    snapshotText = await getSnapshotText(client);
    const connectionStatusLine = snapshotText
      .split("\n")
      .find((line) => line.includes("Connection Status"));
    const connectionStateLine = snapshotText
      .split("\n")
      .find(
        (line) => line.includes("Connected") || line.includes("Disconnected"),
      );
    summary.settingsStatus = connectionStatusLine || "";
    summary.connectionStatus = connectionStateLine || "";

    elements = parseElements(snapshotText);
    const chatNav = findElementRef(elements, {
      nameEquals: "chat",
      role: "link",
    });
    if (!chatNav) {
      throw new Error("Could not locate Chat navigation link");
    }

    console.log("Navigating to Chat interface");
    await client.send("tools/call", {
      name: "browser_click",
      arguments: {
        element: "Chat tab",
        ref: chatNav.ref,
      },
    });

    let chatLoaded = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      await sleep(1000);
      snapshotText = await getSnapshotText(client);
      if (
        snapshotText
          .toLowerCase()
          .includes("ask a question about your database") ||
        snapshotText.toLowerCase().includes("continue the conversation")
      ) {
        chatLoaded = true;
        break;
      }
    }
    if (!chatLoaded) {
      throw new Error("Chat page did not load expected input field");
    }

    await client.send("tools/call", {
      name: "browser_evaluate",
      arguments: {
        function: `() => {
          if (!window.crypto) {
            window.crypto = {};
          }
          if (!window.crypto.randomUUID) {
            window.crypto.randomUUID = () => {
              const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
              return template.replace(/[xy]/g, (c) => {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3) | 0x8;
                return v.toString(16);
              });
            };
          }
          return 'randomUUID-ready';
        }`,
      },
    });

    elements = parseElements(snapshotText);
    let chatInput = findElementRef(elements, {
      nameContains: "ask a question",
      role: "textbox",
    });
    if (!chatInput) {
      chatInput = findElementRef(elements, {
        nameContains: "continue the conversation",
        role: "textbox",
      });
    }
    if (!chatInput) {
      throw new Error("Chat input textbox not found");
    }

    console.log("Entering SQL query");
    await client.send("tools/call", {
      name: "browser_click",
      arguments: {
        element: "Chat input focus",
        ref: chatInput.ref,
      },
    });
    await sleep(300);

    await client.send("tools/call", {
      name: "browser_type",
      arguments: {
        element: "Chat input",
        ref: chatInput.ref,
        text: summary.query,
        slowly: true,
      },
    });
    await sleep(1000);

    const submitResult = await client.send("tools/call", {
      name: "browser_evaluate",
      arguments: {
        function: `() => {
          const form = document.querySelector('form');
          if (!form) return 'form-not-found';
          form.requestSubmit();
          return 'submitted';
        }`,
      },
    });
    console.log(
      "Form submission result:",
      submitResult?.content?.[0]?.text ?? "unknown",
    );
    await sleep(1000);

    const minWaitMs = 180_000;
    const maxWaitMs = 420_000;
    const pollIntervalMs = 10_000;
    const startTime = Date.now();
    let responseData = null;
    let firstResponseTime = null;

    console.log("Waiting for assistant response (minimum 3 minutes)");
    while (Date.now() - startTime < maxWaitMs) {
      await sleep(pollIntervalMs);
      const elapsed = Date.now() - startTime;
      const assistant = await getAssistantResponse(client);
      if (assistant && assistant.text) {
        responseData = assistant;
        if (!firstResponseTime) {
          firstResponseTime = elapsed;
          summary.responseTimeSeconds = Math.round(firstResponseTime / 1000);
          console.log(
            `Received assistant response after ${summary.responseTimeSeconds}s`,
          );
        }
      }

      if (elapsed >= minWaitMs && responseData) {
        break;
      }
    }

    if (!responseData) {
      console.warn("No assistant response captured within expected timeframe");
    } else {
      summary.responseText = responseData.text;
      summary.responseSql = responseData.sql;
    }

    try {
      const networkEval = await client.send("tools/call", {
        name: "browser_evaluate",
        arguments: {
          function: `() => {
            try {
              return JSON.stringify(window.__networkLog || []);
            } catch (err) {
              const message = err && err.message ? err.message : String(err);
              return JSON.stringify({ error: message });
            }
          }`,
        },
      });
      const payload =
        networkEval && Array.isArray(networkEval.content)
          ? networkEval.content[0]?.text
          : null;
      if (payload) {
        const parsed = JSON.parse(payload);
        if (Array.isArray(parsed)) {
          summary.networkRequests = parsed;
        } else if (parsed && typeof parsed === "object" && parsed.error) {
          summary.networkCaptureError = parsed.error;
        }
      }
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      summary.networkCaptureError = message;
      console.warn("Failed to collect network requests", message);
    }

    console.log("\n=== Automation Summary ===");
    console.log(`Settings status line: ${summary.settingsStatus}`);
    console.log(`Connection status line: ${summary.connectionStatus}`);
    console.log(`Query submitted: ${summary.query}`);
    console.log(`Response time (s): ${summary.responseTimeSeconds ?? "n/a"}`);
    console.log(
      `Assistant response preview: ${summary.responseText.slice(0, 200)}`,
    );
    if (summary.responseSql) {
      console.log(
        `Assistant SQL preview: ${summary.responseSql.slice(0, 200)}`,
      );
    }

    const fs = require("fs");
    fs.writeFileSync(
      "automation-summary.json",
      JSON.stringify(summary, null, 2),
    );
    console.log("Saved detailed summary to automation-summary.json");
  } catch (error) {
    console.error("Automation failed:", error);
    process.exitCode = 1;
  } finally {
    client.stop();
  }
})();
