# K. Tools — ChatGPT Plugin (MCP Server)

**Phase 1: 51 easy tools, live as an MCP server ChatGPT can connect to.**

Your 82 free browser tools live on five Vercel apps. The old ChatGPT plugin system is gone, and Custom GPTs retire 11 Dec 2026 — the current way is a **plugin built on an MCP server**. This repo is that server.

## What it does

ChatGPT connects to this server as a **custom MCP server** (Streamable HTTP at `/mcp`). It exposes only **4 MCP tools** — not 51, not 82 — so ChatGPT stays fast and doesn't waste context:

| MCP tool | What it does |
| --- | --- |
| `search_tools(query, category?)` | Find the right tool from a plain-words task |
| `run_tool(slug, inputs)` | Run one of the 51 tools, returns `{result, explanation, live_url}` |
| `get_tool_info(slug)` | Description, inputs, example input/output, live_url |
| `open_tool(slug)` | Link to the full visual tool on the live site |

## The 51 tools (Phase 1 — Tier A, text in / text out)

**Developer-tools (22)** — https://developer-tools-lake.vercel.app
json-formatter, base64-encode-decode, url-encoder-decoder, timestamp-converter, uuid-generator, diff-checker, regex-tester, jwt-decoder, cron-expression-builder, color-converter, unix-permissions-calculator, http-status-code-lookup, password-generator, sql-formatter, sql-query-builder, hash-generator, html-css-js-minifier, css-formatter-beautifier, meta-tag-generator, slug-generator, utm-link-builder, qr-code-generator

**Data-tools, text (12)** — https://data-tools-three.vercel.app
word-character-counter, case-converter, remove-line-breaks, find-replace-text, text-sorter, duplicate-line-remover, lorem-ipsum-generator, markdown-to-html, html-to-markdown, markdown-editor-preview, citation-generator, excel-formula-helper

**Student-tools (10)** — https://student-tools-plum.vercel.app
examsprint-study-planner, cgpa-calculator, gpa-calculator, grade-calculator, exam-countdown, pomodoro-timer, scientific-calculator, equation-solver, habit-tracker, project-timeline-generator

**Business-tools (7)** — https://business-tools-sandy.vercel.app
invoice-generator, quotation-generator, tax-calculator, percentage-discount-calculator, profit-margin-calculator, loan-emi-calculator, salary-calculator

Every tool has a real handler — no stubs. Per-tool deep links use the apps' real routing (`#/tool/<slug>`, HashRouter).

## Not in Phase 1

- **File-tools (20)** — PDF/image processing needs file upload + server processing (Phase 3).
- **Data file tools (11)** — CSV/Excel file handling (Phase 2).
- No login, no user data saved, no OpenAI API key needed. The server is stateless.

## Run locally

```bash
npm install
npm run build
npm test        # 51 test cases, one per tool — all must pass
npm run dev     # starts http://localhost:3000/mcp  (and GET /health)
```

## Test the MCP endpoint (local)

```bash
curl http://localhost:3000/health

# initialize
curl -s -X POST http://localhost:3000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'

# list tools (expect exactly 4: search_tools, run_tool, get_tool_info, open_tool)
curl -s -X POST http://localhost:3000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'

# call run_tool for json-formatter
curl -s -X POST http://localhost:3000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"run_tool","arguments":{"slug":"json-formatter","inputs":{"input":"{\"a\":1}"}}}}'
```

Note: the server is stateless (new transport per request), so `tools/list` and `tools/call` work without a session id.

## Add it in ChatGPT (after deploy)

1. Deploy this repo to Vercel (project name `k-tools-mcp`). The live URL will be `https://k-tools-mcp.vercel.app/mcp` (see `vercel.json` — `/mcp` rewrites to the `api/mcp` serverless function).
2. In ChatGPT on the web: **Plugins → + → Add custom MCP server**.
3. Name: `K. Tools`. Server URL: `https://k-tools-mcp.vercel.app/mcp`. Authentication: none.
4. Create as a plugin, install it, then in any chat type `@K. Tools` and ask, e.g. "format this JSON" or "calculate the EMI for a 100,000 loan at 9% for 24 months".

Plan note: custom MCP servers need a paid ChatGPT plan to add (Business/Enterprise/Edu full, Pro read/fetch). Free accounts generally cannot add a custom server.

## Limits

- Stateless, no file uploads in Phase 1, no saved history.
- Vercel function timeout is 30s (`maxDuration: 30` in `vercel.json`); all 51 tools run in milliseconds.
- QR codes are rendered by `api.qrserver.com` (image URL returned, not generated here).
- JWT decoding does not verify signatures — decoding only.
- The scientific calculator uses a hand-written tokenizer/parser, never `eval()`.

## Project layout

```
api/mcp.ts            Vercel serverless entry (POST /mcp, GET health)
src/index.ts          Local dev HTTP server (port 3000)
src/server.ts         McpServer + the 4 MCP tools
src/tools.ts          Registry of all 51 tools (slug, name, category, live_url, example)
src/handlers.ts       runTool(slug, inputs) dispatch
src/handlers/dev.ts       22 developer-tools handlers
src/handlers/data.ts      12 data-tools handlers
src/handlers/student.ts   10 student-tools handlers
src/handlers/business.ts   7 business-tools handlers
test/test-tools.mjs   51 test cases, one per tool
vercel.json           /mcp -> api/mcp, maxDuration 30
```

## Adding a tool (Phase 2/3)

1. Add its entry to `src/tools.ts` (slug, name, category, description, inputs, example).
2. Add its handler to the right file under `src/handlers/` and to that file's handler map.
3. Add one test case to `test/test-tools.mjs`.
4. Run `npm test` — all cases must pass.
