const { spawn } = require('child_process');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Client {
  constructor() {
    this.proc = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = '';
  }
  async start() {
    this.proc = spawn('docker', ['run','--rm','-i','--add-host=host.docker.internal:host-gateway','mcp/playwright','--headless'], { stdio: ['pipe','pipe','pipe'] });
    this.proc.stdout.on('data', (data) => {
      this.buffer += data.toString();
      const parts = this.buffer.split('\n');
      this.buffer = parts.pop();
      for (const part of parts) {
        const line = part.trim();
        if (!line) continue;
        const msg = JSON.parse(line);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message || 'MCP error'));
          else resolve(msg.result);
        }
      }
    });
    this.proc.stderr.on('data', (data) => {
      if (data.toString().trim()) console.error('stderr', data.toString().trim());
    });
    await sleep(2000);
  }
  async send(method, params = {}) {
    const id = this.nextId++;
    const payload = { jsonrpc: '2.0', id, method, params };
    const promise = new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout waiting for ${method}`));
        }
      }, 60000);
    });
    this.proc.stdin.write(JSON.stringify(payload) + '\n');
    return promise;
  }
  stop() {
    if (this.proc) this.proc.kill();
  }
}

function findRef(snapshotText, keyword) {
  const lines = snapshotText.split('\n');
  for (const line of lines) {
    if (line.toLowerCase().includes(keyword.toLowerCase())) {
      const match = line.match(/\[ref=([^\]]+)\]/);
      if (match) return match[1];
    }
  }
  return null;
}

(async () => {
  const client = new Client();
  try {
    await client.start();
    await client.send('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test-type', version: '0.0.5' }
    });
    await client.send('tools/call', {
      name: 'browser_resize',
      arguments: { width: 1280, height: 900 }
    });
    await client.send('tools/call', {
      name: 'browser_navigate',
      arguments: { url: 'http://host.docker.internal:5176/chat' }
    });
    await sleep(3000);

    let snapshot = await client.send('tools/call', {
      name: 'browser_snapshot',
      arguments: {}
    });
    let text = snapshot?.content?.[0]?.text ?? '';
    let inputRef = findRef(text, 'Ask a question');
    if (!inputRef) throw new Error('input not found');

    await client.send('tools/call', {
      name: 'browser_evaluate',
      arguments: {
        function: `() => {\n          if (!window.crypto) window.crypto = {};\n          if (!window.crypto.randomUUID) {\n            window.crypto.randomUUID = () => {\n              const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';\n              return template.replace(/[xy]/g, (c) => {\n                const r = Math.random() * 16 | 0;\n                const v = c === 'x' ? r : (r & 0x3) | 0x8;\n                return v.toString(16);\n              });\n            };\n          }\n          return 'ready';\n        }`
      }
    });

    await client.send('tools/call', {
      name: 'browser_click',
      arguments: { element: 'Chat input focus', ref: inputRef }
    });
    await sleep(300);

    await client.send('tools/call', {
      name: 'browser_type',
      arguments: {
        element: 'Chat input',
        ref: inputRef,
        text: 'SHOW TABLES',
        slowly: true
      }
    });
    await sleep(500);

    await client.send('tools/call', {
      name: 'browser_evaluate',
      arguments: {
        function: `() => {\n          const form = document.querySelector('form');\n          if (!form) return 'form-missing';\n          form.requestSubmit();\n          return 'submitted';\n        }`
      }
    });
    await sleep(2000);

    const requests = await client.send('tools/call', {
      name: 'browser_network_requests',
      arguments: {}
    });
    require('fs').writeFileSync('type-requests.json', JSON.stringify(requests, null, 2));
  } catch (err) {
    console.error('test failed:', err);
  } finally {
    client.stop();
  }
})();
