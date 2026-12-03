// Dispatch: one map for all 51 tools. runTool is the single entry point
// used by the MCP server and by the test script.
import { findTool, liveUrl } from "./tools.js";
import { DEV_HANDLERS, type HandlerResult, type Inputs } from "./handlers/dev.js";
import { DATA_HANDLERS } from "./handlers/data.js";
import { STUDENT_HANDLERS } from "./handlers/student.js";
import { BUSINESS_HANDLERS } from "./handlers/business.js";

export const ALL_HANDLERS: Record<string, (inputs: Inputs) => HandlerResult> = {
  ...DEV_HANDLERS,
  ...DATA_HANDLERS,
  ...STUDENT_HANDLERS,
  ...BUSINESS_HANDLERS,
};

export interface RunToolResult {
  success: boolean;
  slug: string;
  name: string;
  category: string;
  result: string;
  explanation: string;
  live_url: string;
  data?: unknown;
}

export function runTool(slug: string, inputs: Inputs = {}): RunToolResult {
  const tool = findTool(slug);
  if (!tool) {
    const known = Object.keys(ALL_HANDLERS).join(", ");
    return {
      success: false,
      slug,
      name: "Unknown tool",
      category: "",
      result: `Unknown tool slug "${slug}". Use search_tools to find a valid slug. Known slugs: ${known}.`,
      explanation: "The slug did not match any of the 51 tools.",
      live_url: "https://feature-hub-theta.vercel.app",
    };
  }
  const handler = ALL_HANDLERS[slug];
  if (!handler) {
    return {
      success: false,
      slug,
      name: tool.name,
      category: tool.category,
      result: `Tool "${tool.name}" is registered but has no handler yet.`,
      explanation: tool.description,
      live_url: liveUrl(tool),
    };
  }
  try {
    const out = handler(inputs ?? {});
    return {
      success: true,
      slug,
      name: tool.name,
      category: tool.category,
      result: out.result,
      explanation: `${tool.description} Open the full tool in your browser for the visual version: ${liveUrl(tool)}`,
      live_url: liveUrl(tool),
      data: out.data,
    };
  } catch (e: any) {
    return {
      success: false,
      slug,
      name: tool.name,
      category: tool.category,
      result: `Error running ${tool.name}: ${e?.message ?? String(e)}`,
      explanation: `${tool.description} Check the inputs: ${tool.inputs}`,
      live_url: liveUrl(tool),
    };
  }
}
