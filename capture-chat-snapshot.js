const { spawn } = require('child_process');
const fs = require('fs');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Client {
  constructor() {
    this.proc = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = '';
  }
  async start() {
    this.proc = spawn('docker', [
      'run','--rm','-i','--add-host=host.docker.internal:host-gateway','mcp/playwright','--headless'
    ], { stdio: ['pipe','pipe','pipe'] });
    this.proc.stdout.on('data', (data) => {
      this.buffer += data.toString();
      const parts = this.buffer.split('\n');
      this.buffer = parts.pop();
      for (const part of parts) {
        const line = part.trim();
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message || 'MCP error'));
            else resolve(msg.result);
          }
        } catch (err) {
          console.error('parse error', line);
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
          reject(new Error(`Timeout for ${method}`));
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

(async () => {
  const client = new Client();
  try {
    await client.start();
    await client.send('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'chat-snapshot', version: '1.0.0' }
    });
    await client.send('tools/call', {
      name: 'browser_resize',
      arguments: { width: 1280, height: 900 }
    });
    await client.send('tools/call', {
      name: 'browser_navigate',
      arguments: { url: 'http://host.docker.internal:5176/chat' }
    });
    await sleep(5000);
    const snapshot = await client.send('tools/call', {
      name: 'browser_snapshot',
      arguments: {}
    });
    fs.writeFileSync('chat-snapshot.txt', snapshot?.content?.[0]?.text ?? '', 'utf8');
    console.log('Snapshot written to chat-snapshot.txt');
  } catch (err) {
    console.error('Error capturing chat snapshot:', err);
  } finally {
    client.stop();
  }
})();
