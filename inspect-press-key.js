const { spawn } = require('child_process');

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
      if (data.toString().trim()) console.error(data.toString().trim());
    });
    await new Promise((resolve) => setTimeout(resolve, 2000));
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
      }, 10000);
    });
    this.proc.stdin.write(JSON.stringify(payload) + '\n');
    return promise;
  }
  stop() {
    if (this.proc) this.proc.kill();
  }
}

(async () => {
  const client = new Client();
  await client.start();
  try {
    await client.send('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'schema-inspect', version: '0.0.1' }
    });
    const tools = await client.send('tools/list');
    const pressKey = tools.tools.find((tool) => tool.name === 'browser_press_key');
    console.log(JSON.stringify(pressKey, null, 2));
  } finally {
    client.stop();
  }
})();
