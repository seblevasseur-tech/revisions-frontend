import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const browserDistDir = path.resolve(__dirname, 'dist', 'revisions-frontend', 'browser');
const legacyDistDir = path.resolve(__dirname, 'dist', 'revisions-frontend');
const distDir = fs.existsSync(path.join(browserDistDir, 'index.html')) ? browserDistDir : legacyDistDir;
const indexFile = path.join(distDir, 'index.html');
const port = Number(process.env.PORT || 4200);
const host = '0.0.0.0';
const backendBaseUrl = (
  process.env.BACKEND_URL || 'https://revisions-backend-production.up.railway.app'
).replace(/\/+$/, '');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendFile(res, filePath, isIndex = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';
  const cacheControl = isIndex
    ? 'no-cache, no-store, must-revalidate'
    : 'public, max-age=31536000, immutable';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
    });
    res.end(content);
  });
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function proxyApiRequest(req, res) {
  const targetUrl = `${backendBaseUrl}${req.url}`;
  try {
    const method = req.method || 'GET';
    const headers = {};
    if (req.headers['content-type']) {
      headers['content-type'] = req.headers['content-type'];
    }
    if (req.headers['accept']) {
      headers['accept'] = req.headers['accept'];
    }

    const init = { method, headers };
    if (method !== 'GET' && method !== 'HEAD') {
      const body = await readRequestBody(req);
      if (body.length > 0) {
        init.body = body;
      }
    }

    const upstream = await fetch(targetUrl, init);
    const responseBuffer = Buffer.from(await upstream.arrayBuffer());
    const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8';

    res.writeHead(upstream.status, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });
    res.end(responseBuffer);
  } catch (err) {
    console.error(`API proxy error for ${targetUrl}:`, err);
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ code: 'UPSTREAM_ERROR', message: 'Impossible de joindre le serveur de révisions.' }));
  }
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';
  const urlPath = rawUrl.split('?')[0];

  if (urlPath === '/api' || urlPath.startsWith('/api/')) {
    proxyApiRequest(req, res);
    return;
  }

  let safePath;
  try {
    safePath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const relativePath = safePath.replace(/^\/+/, '');
  const candidate = path.resolve(distDir, relativePath || 'index.html');

  if (candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate, candidate === indexFile);
    return;
  }

  sendFile(res, indexFile, true);
});

server.listen(port, host, () => {
  console.log(`Revisions frontend serving ${distDir} on http://${host}:${port} (API -> ${backendBaseUrl})`);
});
