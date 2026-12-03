// Vercel serverless entry for /mcp.
// Stateless per request (required on serverless): a fresh McpServer and a
// fresh StreamableHTTPServerTransport with no session ID for every request.
// Vercel rewrites /mcp -> /api/mcp (see vercel.json).
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer as createMcpServer } from "../src/server.js";
import { TOOLS } from "../src/tools.js";

export default async function handler(req: any, res: any): Promise<void> {
  if (req.method === "GET") {
    res.status(200).json({ ok: true, name: "k-tools", version: "1.0.0", tools: TOOLS.length, mcp_tools: 4 });
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST /mcp for JSON-RPC or GET /mcp for health." });
    return;
  }
  try {
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    const server = createMcpServer();
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e: any) {
    if (!res.headersSent) {
      res.status(500).json({ error: e?.message ?? String(e) });
    }
  }
}
