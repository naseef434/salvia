// Tiny static server for the exported site in ./out
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const root = path.resolve("out"), port = Number(process.argv[2] || 3211);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml" };
http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const tries = [url, `${url}.html`, path.posix.join(url, "index.html")].map((u) => path.join(root, u));
  const file = tries.find((f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile());
  const target = file ?? path.join(root, "404.html");
  const zip = /\.(html|js|css|json|svg|txt|xml)$/.test(target) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? ""); // as any real host does
  res.writeHead(file ? 200 : 404, { ...(zip && { "Content-Encoding": "gzip", Vary: "Accept-Encoding" }), "Content-Type": types[path.extname(target)] ?? "application/octet-stream", "Cache-Control": url.startsWith("/_next/static") ? "public, max-age=31536000, immutable" : "no-cache" });
  const body = fs.createReadStream(target); (zip ? body.pipe(zlib.createGzip()) : body).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`Serving ./out on http://localhost:${port}`));
