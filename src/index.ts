// Local dev entry: HTTP server on port 3000 with /mcp (Streamable HTTP)
// and /health. Stateless: a fresh server + transport per request, exactly
// like the Vercel entry, so local behaviour matches production.
import { createServer } from "node:http";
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
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "Not found. Use POST /mcp or GET /health." }));
});

http.listen(PORT, () => {
  console.log(`K. Tools MCP server listening on http://localhost:${PORT}/mcp`);
  console.log(`Health: http://localhost:${PORT}/health  (${TOOLS.length} tools, 4 MCP tools)`);
});
