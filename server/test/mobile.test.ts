import { WebSocket } from 'ws';
import { PROTOCOL_VERSION, type S2C } from '@shared';
import { startMobileServer } from '../src/net/mobileServer';

function nextMessage(ws: WebSocket): Promise<S2C> {
  return new Promise((resolve) => {
    ws.once('message', (data) => resolve(JSON.parse(data.toString()) as S2C));
  });
}

describe('phone-hosted server', () => {
  it('reports the address the guests must type', async () => {
    const server = await startMobileServer({ port: 0, host: '127.0.0.1' });
    try {
      const res = await fetch(`http://127.0.0.1:${server.port}/api/net`);
      expect(res.status).toBe(200);
      const info = (await res.json()) as { ok: boolean; host: string; port: number; protocol: number };
      expect(info.ok).toBe(true);
      expect(info.host).toBe('phone');
      expect(info.port).toBe(server.port);
      expect(info.protocol).toBe(PROTOCOL_VERSION);
      expect(server.port).toBeGreaterThan(0);
    } finally {
      await server.close();
    }
  });

  it('plays the same handshake as the desktop server', async () => {
    const server = await startMobileServer({ port: 0, host: '127.0.0.1' });
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`);
    try {
      await new Promise<void>((resolve, reject) => {
        ws.once('open', () => resolve());
        ws.once('error', reject);
      });
      const welcome = nextMessage(ws);
      ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: 'PhoneTester', classId: 'knight' }));
      const msg = await welcome;
      expect(msg.t).toBe('welcome');
      if (msg.t === 'welcome') {
        expect(msg.v).toBe(PROTOCOL_VERSION);
        expect(msg.name).toBe('PhoneTester');
        expect(msg.token).toMatch(/^[0-9a-f]{32}$/);
      }
    } finally {
      ws.close();
      await server.close();
    }
  });

  it('lets the WebView read its own address across origins', async () => {
    const server = await startMobileServer({ port: 0, host: '127.0.0.1' });
    try {
      const url = `http://127.0.0.1:${server.port}/api/net`;
      const preflight = await fetch(url, { method: 'OPTIONS', headers: { origin: 'http://localhost' } });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get('access-control-allow-origin')).toBe('*');

      const res = await fetch(url, { headers: { origin: 'http://localhost' } });
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
    } finally {
      await server.close();
    }
  });

  it('serves no web page, only the game socket', async () => {
    const server = await startMobileServer({ port: 0, host: '127.0.0.1' });
    try {
      const res = await fetch(`http://127.0.0.1:${server.port}/`);
      expect(res.status).toBe(404);
    } finally {
      await server.close();
    }
  });
});
