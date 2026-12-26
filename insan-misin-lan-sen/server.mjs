import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const KOK = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8123;
const TIP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

createServer(async (req, res) => {
  const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const dosya = normalize(join(KOK, yol === '/' ? 'index.html' : yol));
  // Sadece oyun klasörünün içinden, ve sadece web dosyaları sunulur
  if (!dosya.startsWith(KOK) || !TIP[extname(dosya)] || dosya.includes('node_modules')) {
    res.writeHead(404).end('Yok');
    return;
  }
  try {
    res.writeHead(200, { 'Content-Type': TIP[extname(dosya)], 'Cache-Control': 'no-cache' }).end(await readFile(dosya));
  } catch {
    res.writeHead(404).end('Yok');
  }
}).on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log('Oyun zaten çalışıyor, tarayıcı açılıyor.');
  if (!process.argv.includes('--no-open')) exec(`start "" http://localhost:${PORT}`);
}).listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`İnsan mısın lan sen? çalışıyor: ${url}  (kapatmak için bu pencereyi kapat)`);
  if (!process.argv.includes('--no-open')) exec(`start "" ${url}`);
});
