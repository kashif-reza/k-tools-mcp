// Local dev entry: HTTP server on port 3000 with /mcp (Streamable HTTP)
// and /health. Stateless: a fresh server + transport per request, exactly
// like the Vercel entry, so local behaviour matches production.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer as createMcpServer } from "./server.js";
import { TOOLS } from "./tools.js";

const PORT = Number(process.env.PORT ?? 3000);

function readBody(req: import("node:http").IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve(undefined);
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}


const LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>K-Tools MCP — 51 free tools for ChatGPT</title>
<meta name="description" content="51 free browser tools exposed to ChatGPT as a custom MCP server — developer, data, student and business tools." />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<meta name="theme-color" content="#006A4E" />
<meta property="og:type" content="website" />
<meta property="og:title" content="K-Tools MCP — 51 free tools for ChatGPT" />
<meta property="og:description" content="51 free browser tools exposed to ChatGPT as a custom MCP server — developer, data, student and business tools." />
<meta property="og:url" content="https://k-tools-mcp.vercel.app/" />
<meta property="og:image" content="https://k-tools-mcp.vercel.app/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="627" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="K-Tools MCP — 51 free tools for ChatGPT" />
<meta name="twitter:description" content="51 free browser tools exposed to ChatGPT as a custom MCP server — developer, data, student and business tools." />
<meta name="twitter:image" content="https://k-tools-mcp.vercel.app/og-image.png" />
<style>body{background:#0b0f0e;color:#f1f1f1;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:24px;box-sizing:border-box}h1{color:#00c890;font-size:2rem;margin:.2em 0}p{color:#b8c6d8;max-width:560px;line-height:1.6}a{color:#00c890}</style>
</head>
<body>
<h1>K-Tools MCP</h1>
<p>51 free browser tools — developer, data, student and business — exposed to ChatGPT as a custom MCP server.</p>
<p>MCP endpoint: <a href="/mcp">/mcp</a> &nbsp;·&nbsp; Health: <a href="/health">/health</a></p>
</body>
</html>
`;

const STATIC_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

// Serve /og-image.png and /favicon.svg from the repo public/ folder.
// Tries the working directory first, then dist/src and src layouts.
async function serveStatic(pathname: string, res: import("node:http").ServerResponse): Promise<boolean> {
  const file = pathname === "/og-image.png" ? "og-image.png" : pathname === "/favicon.svg" ? "favicon.svg" : null;
  if (!file) return false;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(process.cwd(), "public", file),
    path.join(here, "..", "..", "public", file),
    path.join(here, "..", "public", file),
  ];
  for (const p of candidates) {
    try {
      const data = await readFile(p);
      res.writeHead(200, {
        "content-type": STATIC_TYPES[path.extname(file)] ?? "application/octet-stream",
        "cache-control": "public, max-age=86400",
      });
      res.end(data);
      return true;
    } catch {
      // try the next location
    }
  }
  return false;
}

const http = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  // Vercel runs this as a Node server (not api/ functions), and vercel.json
  // rewrites /mcp -> /api/mcp, so accept both paths for GET and POST.
  const isMcpPath = url.pathname === "/mcp" || url.pathname === "/api/mcp";
  if (req.method === "GET" && (url.pathname === "/health" || isMcpPath)) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, name: "k-tools", version: "1.0.0", tools: TOOLS.length, mcp_tools: 4 }));
    return;
  }
  if (req.method === "POST" && isMcpPath) {
    try {
      const body = await readBody(req);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      const server = createMcpServer();
      await server.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch (e: any) {
      if (!res.headersSent) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: e?.message ?? String(e) }));
      }
    }
    return;
  }
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(LANDING_HTML);
    return;
  }
  if (req.method === "GET" && (url.pathname === "/og-image.png" || url.pathname === "/favicon.svg")) {
    if (await serveStatic(url.pathname, res)) return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "Not found. Use POST /mcp or GET /health." }));
});

http.listen(PORT, () => {
  console.log(`K. Tools MCP server listening on http://localhost:${PORT}/mcp`);
  console.log(`Health: http://localhost:${PORT}/health  (${TOOLS.length} tools, 4 MCP tools)`);
});
