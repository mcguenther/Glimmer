import { execFile } from 'node:child_process';

export const localSavePath = '/__glimmer_reader/save';
const maxBytes = 512 * 1024;
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function respond(response, status, result) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(result));
}

function applyEdits(repo, body) {
  return new Promise(resolve => {
    const child = execFile('python3', ['tools/script-reader/apply_dialogue_edits.py', '-', '--apply', '--quiet'],
      { cwd: repo, maxBuffer: 4 * maxBytes }, (error, _stdout, stderr) => {
        if (!error) resolve({ status: 200, result: { saved: true } });
        else if (error.code === 1) resolve({ status: 409, result: { detail: stderr.trim() } });
        else resolve({ status: 500, result: { detail: error.message } });
      });
    child.stdin.on('error', () => {}); // The process may exit early, e.g. if Python is unavailable.
    child.stdin.end(body);
  });
}

export function configureLocalSave(server, repo) {
  let pending;
  server.middlewares.use((request, response, next) => {
    if (request.url !== localSavePath) return next();
    void save(request, response);
  });

  async function save(request, response) {
    const address = server.httpServer?.address();
    const host = `localhost:${address?.port}`;
    const headers = request.headers;
    if (!address || !loopback.has(request.socket.remoteAddress) || headers.host !== host
      || headers.origin !== `http://${host}` || headers.forwarded || headers['x-forwarded-host']
      || (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin')) {
      return respond(response, 403, {});
    }
    if (request.method !== 'POST') return respond(response, 405, {});
    if (headers['content-type'] !== 'application/json') return respond(response, 415, {});

    try {
      let bytes = 0;
      const chunks = [];
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length;
        if (bytes > maxBytes) {
          request.resume();
          return respond(response, 413, {});
        }
        chunks.push(chunk);
      }
      if (pending) return respond(response, 409, { busy: true });

      pending = applyEdits(repo, Buffer.concat(chunks));
      try {
        const { status, result } = await pending;
        respond(response, status, result);
      } finally {
        pending = undefined;
      }
    } catch (error) {
      if (!response.destroyed && !response.headersSent) respond(response, 500, { detail: error.message });
    }
  }

  return () => pending;
}
