#!/usr/bin/env node
// Tiny zero-dependency preview server for the solver prototype.
// Serves the site root (so ../sims/vendor/katex resolves) and opens nothing.
//
//   node solver/tools/serve.mjs
//   → http://localhost:8080/solver/
//
// Use PORT=xxxx to pick another port.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, '../..');
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  try {
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad request');
      return;
    }

    if (urlPath === '/solver') {
      res.writeHead(302, { Location: '/solver/' });
      res.end();
      return;
    }

    const rel = urlPath.replace(/^\/+/, '');
    if (!rel) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>Preview</title><p><a href="/solver/">Open the Physics FRQ Problem Solver</a></p>');
      return;
    }

    let filePath = path.resolve(SITE_ROOT, rel);
    if (filePath !== SITE_ROOT && !filePath.startsWith(SITE_ROOT + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Not found: ${urlPath}`);
      return;
    }

    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(error));
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Try:  PORT=8081 node solver/tools/serve.mjs`);
  } else {
    console.error(error.message);
  }
  process.exit(1);
});

// Bind the unspecified IPv6 address with dual-stack enabled (the default on
// Node), so both http://localhost:PORT and http://127.0.0.1:PORT work. On
// Windows, localhost resolves to ::1 first, so an IPv4-only listener makes
// http://localhost:PORT unreachable in some browsers.
server.listen({ port: PORT, host: '::' }, () => {
  console.log(`Physics FRQ Problem Solver preview: http://localhost:${PORT}/solver/`);
  console.log(`Fallback address:              http://127.0.0.1:${PORT}/solver/`);
  console.log('Press Ctrl+C to stop.');
});
