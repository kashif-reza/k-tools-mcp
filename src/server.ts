// Creates the MCP server with exactly 4 tools. The 51 real tools are
// reached through run_tool by slug — ChatGPT never sees 82 separate tools.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { TOOLS, findTool, liveUrl, searchTools } from "./tools.js";
import { runTool } from "./handlers.js";

const categoryEnum = z.enum(["developer-tools", "data-tools", "student-tools", "business-tools"]);

export function createServer(): McpServer {
  const server = new McpServer(
    { name: "k-tools", version: "1.0.0" },
    {
      capabilities: { tools: {} },
      instructions:
        "K. Tools — 51 free browser tools (developer, data, student, business). " +
        "Always search_tools first to find the right tool, then run_tool with its slug. " +
        "Explain the result in simple words, then share the live_url so the user can open the full visual tool. " +
        "If a tool errors, say what input was wrong and how to fix it. " +
        "Never invent a result — only report what run_tool returned.",
    },
  );

  server.registerTool(
    "search_tools",
    {
      description: "Search the 51 K. Tools by what the user wants to do (e.g. 'convert csv to json', 'calculate loan emi', 'format json'). Returns matching tools with slug, name, category, description and live_url.",
      inputSchema: {
        query: z.string().describe("What the user wants to do, in plain words."),
        category: categoryEnum.optional().describe("Optional filter: developer-tools, data-tools, student-tools or business-tools."),
      },
    },
    async ({ query, category }) => {
      const matches = searchTools(query, category);
      const text = JSON.stringify(
        { count: matches.length, tools: matches.map((t) => ({ slug: t.slug, name: t.name, category: t.category, description: t.description, live_url: liveUrl(t) })) },
        null,
        2,
      );
      return { content: [{ type: "text" as const, text }] };
    },
  );

  server.registerTool(
    "run_tool",
    {
      description: "Run one K. Tool by slug with its inputs. Returns {result, explanation, live_url}. Use search_tools or get_tool_info first if you are unsure of the slug or its inputs.",
      inputSchema: {
        slug: z.string().describe("The tool slug, e.g. 'json-formatter', 'loan-emi-calculator', 'cgpa-calculator'."),
        inputs: z.record(z.string(), z.any()).describe("The tool inputs as an object, e.g. {\"input\": \"{\\\"a\\\":1}\"} for json-formatter."),
      },
    },
    async ({ slug, inputs }) => {
      const out = runTool(slug, inputs ?? {});
      return { content: [{ type: "text" as const, text: JSON.stringify(out, null, 2) }] };
    },
  );

  server.registerTool(
    "get_tool_info",
    {
      description: "Get full details for one tool: description, expected inputs, an example input/output, and its live_url.",
      inputSchema: {
        slug: z.string().describe("The tool slug, e.g. 'regex-tester'."),
      },
    },
    async ({ slug }) => {
      const tool = findTool(slug);
      if (!tool) {
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `Unknown tool slug "${slug}". Use search_tools to find a valid slug.` }) }] };
      }
      const example = runTool(slug, tool.exampleInputs);
      const text = JSON.stringify(
        {
          success: true,
          slug: tool.slug,
          name: tool.name,
          category: tool.category,
          description: tool.description,
          inputs: tool.inputs,
          exampleInputs: tool.exampleInputs,
          exampleResult: example.success ? example.result : `Example failed: ${example.result}`,
          live_url: liveUrl(tool),
        },
        null,
        2,
      );
      return { content: [{ type: "text" as const, text }] };
    },
  );

  server.registerTool(
    "open_tool",
    {
      description: "Get the link to open the full visual version of a tool on the live K. Tools website.",
      inputSchema: {
        slug: z.string().describe("The tool slug, e.g. 'pomodoro-timer'."),
      },
    },
    async ({ slug }) => {
      const tool = findTool(slug);
      if (!tool) {
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: false, error: `Unknown tool slug "${slug}". Use search_tools to find a valid slug.` }) }] };
      }
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({ success: true, slug: tool.slug, name: tool.name, live_url: liveUrl(tool), note: "Open this link for the full interactive tool in the browser." }, null, 2),
        }],
      };
    },
  );

  return server;
}

export { TOOLS };
