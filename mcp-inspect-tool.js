const { spawn } = require('child_process');

class PlaywrightMCP {
  constructor() {
    this.process = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = '';
  }

  async start() {
    const dockerArgs = [
      'run', '--rm', '-i',
      '--add-host=host.docker.internal:host-gateway',
      'mcp/playwright',
      '--headless'
    ];

    this.process = spawn('docker', dockerArgs, {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.process.stdout.on('data', (data) => {
      this.buffer += data.toString();
      const lines = this.buffer.split('\n');
      this.buffer = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const msg = JSON.parse(trimmed);
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message || 'Unknown MCP error'));
            else resolve(msg.result);
          }
        } catch (err) {
          console.error('Parse error:', trimmed);
        }
      }
    });

    this.process.stderr.on('data', (data) => {
      const text = data.toString();
      if (text.trim()) console.error('[stderr]', text.trim());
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
      }, 45000);
    });
    this.process.stdin.write(JSON.stringify(payload) + '\n');
    return promise;
  }

  stop() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}

(async () => {
  const client = new PlaywrightMCP();
  await client.start();

  try {
    await client.send('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'codex-cli-test', version: '0.1.0' }
    });

    const tools = await client.send('tools/list');
    const resizeTool = tools.tools.find((tool) => tool.name === 'browser_resize');
    console.log(JSON.stringify(resizeTool, null, 2));
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 500));
    client.stop();
  }
})();
