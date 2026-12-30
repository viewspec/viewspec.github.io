import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

/** Serves `dist/` the way GitHub Pages does, for the browser tests. */
const root = resolve("dist");
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

createServer(async (request, response) => {
  try {
    const { pathname, search } = new URL(request.url, "http://localhost");
    let file = join(root, decodeURIComponent(pathname));
    if (file !== root && !file.startsWith(root + sep)) throw new Error("outside dist");
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith("/")) return response.writeHead(301, { location: `${pathname}/${search}` }).end();
      file = join(file, "index.html");
    }
    const body = await readFile(file);
    response.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
  }
}).listen(Number(process.env.E2E_PORT ?? 4817), "127.0.0.1");
