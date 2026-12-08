const http = require('http');
const fs = require('fs');
const path = require('path');

const port = 4322;
const dir = 'C:\\Users\\DKimutai.CIFOR-ICRAF\\OneDrive - CIFOR-ICRAF\\Documents\\work\\tunza';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    pathname = req.url;
  }

  // Strip trailing slash so folder requests map cleanly to index.html
  const clean = pathname.replace(/\/+$/, '') || '/';
  const ext = path.extname(clean);
  const target = ext ? clean : clean + '/index.html';

  const filePath = path.join(dir, target.replace(/^[/\\]+/, ''));

  // Prevent path traversal
  if (!filePath.startsWith(dir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found: ' + filePath);
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use.`);
  } else {
    console.error('Server error:', err);
  }
});

server.listen(port, () => {
  console.log(`Tunza MWG server running at http://localhost:${port}/`);
  console.log(`Serving files from: ${dir}`);
});