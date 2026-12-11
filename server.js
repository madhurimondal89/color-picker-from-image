const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8'
};

function sendFile(res, filePath, statusCode = 200) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Internal Server Error');
            return;
        }
        const headers = {
            'Content-Type': contentType,
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Content-Security-Policy': [
                "default-src 'self'",
                "script-src 'self' 'unsafe-inline'",
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                "font-src 'self' https://fonts.gstatic.com",
                "img-src 'self' data: blob: https:",
                "connect-src 'self'",
                "object-src 'none'",
                "base-uri 'self'"
            ].join('; '),
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'SAMEORIGIN',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Cache-Control': ext === '.html' || ext === '.js' || ext === '.css'
                ? 'public, max-age=0, must-revalidate'
                : 'public, max-age=31536000'
        };
        res.writeHead(statusCode, headers);
        res.end(data);
    });
}

const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];

    if (cleanUrl === '/guide.html') {
        res.writeHead(301, { Location: '/guide' });
        res.end();
        return;
    }

    let targetPath;
    if (cleanUrl === '/') {
        targetPath = path.join(publicDir, 'index.html');
    } else if (cleanUrl === '/guide') {
        targetPath = path.join(publicDir, 'guide.html');
    } else {
        const safeRel = path.normalize(cleanUrl).replace(/^(\.\.[/\\])+/, '');
        targetPath = path.join(publicDir, safeRel);
    }

    if (!targetPath.startsWith(publicDir)) {
        sendFile(res, path.join(publicDir, '404.html'), 404);
        return;
    }

    fs.stat(targetPath, (err, stats) => {
        if (err || !stats.isFile()) {
            sendFile(res, path.join(publicDir, '404.html'), 404);
            return;
        }
        sendFile(res, targetPath, 200);
    });
});

server.listen(port, () => {
    console.log(`Color Picker Pro static server running at http://localhost:${port}`);
});
