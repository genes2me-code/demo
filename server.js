const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { renderPage, routeForFile } = require("./site-template");

const root = path.resolve(__dirname);
const port = Number(process.env.PORT) || 5173;
const basePath = (process.env.BASE_PATH || "/demo").replace(/\/+$/, "");

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function resolveFile(pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decodedPath.includes("\0") || decodedPath.includes("\\")) {
    return null;
  }

  if (decodedPath === basePath || decodedPath.startsWith(`${basePath}/`)) {
    decodedPath = decodedPath.slice(basePath.length) || "/";
  }

  const relativePath = decodedPath.replace(/^\/+/, "");
  const requestedPath = path.resolve(root, relativePath || "index.html");
  if (requestedPath !== root && !requestedPath.startsWith(root + path.sep)) {
    return null;
  }

  const candidates = [requestedPath];
  if (!path.extname(requestedPath)) {
    candidates.push(requestedPath + ".html");
    candidates.push(path.join(requestedPath, "index.html"));
  }

  return candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch {
      return false;
    }
  }) || null;
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, "http://localhost").pathname;
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  const file = resolveFile(pathname);
  if (!file) {
    response.writeHead(404, {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    });
    response.end("Page or asset not found");
    return;
  }

  const extension = path.extname(file).toLowerCase();
  const contentType = contentTypes[extension] || "application/octet-stream";
  const headers = {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };

  if (request.method === "HEAD") {
    response.writeHead(200, headers);
    response.end();
    return;
  }

  if (extension === ".html") {
    try {
      const source = fs.readFileSync(file, "utf8");
      const rendered = renderPage(source, routeForFile(file, root));
      response.writeHead(200, headers);
      response.end(rendered);
    } catch (error) {
      console.error(`Unable to render ${file}:`, error);
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Unable to render page");
    }
    return;
  }

  response.writeHead(200, headers);

  fs.createReadStream(file)
    .on("error", (error) => {
      console.error(`Unable to read ${file}:`, error);
      if (!response.headersSent) {
        response.writeHead(500);
      }
      response.end("Unable to read file");
    })
    .pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Local site running at http://127.0.0.1:${port}`);
  console.log("Press Ctrl+C to stop the server.");
});
