// Developer-tools handlers (22). All real implementations, no stubs.
import { createHash, randomInt, randomUUID } from "node:crypto";

export type Inputs = Record<string, any>;
export interface HandlerResult {
  result: string;
  data?: unknown;
}

function str(v: unknown, name: string): string {
  if (typeof v !== "string" || v === "") throw new Error(`"${name}" is required and must be a non-empty string.`);
  return v;
}
function num(v: unknown, name: string): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) throw new Error(`"${name}" must be a number.`);
  return n;
}
function optNum(v: unknown, fallback: number): number {
  if (v === undefined || v === null || v === "") return fallback;
  return num(v, "value");
}

export function jsonFormatter(i: Inputs): HandlerResult {
  const input = str(i.input, "input");
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (e: any) {
    return { result: `Invalid JSON: ${e.message}\n\nTip: check for missing quotes, trailing commas, or unquoted keys.` };
  }
  return { result: JSON.stringify(parsed, null, 2), data: parsed };
}

export function base64EncodeDecode(i: Inputs): HandlerResult {
  const mode = String(i.mode ?? "encode").toLowerCase();
  const text = str(i.text, "text");
  if (mode === "encode") {
    return { result: Buffer.from(text, "utf8").toString("base64") };
  }
  if (mode === "decode") {
    const clean = text.replace(/\s+/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 !== 0) {
      throw new Error("Invalid Base64 input: it must use only A-Z, a-z, 0-9, +, / and up to two '=' padding characters.");
    }
    return { result: Buffer.from(clean, "base64").toString("utf8") };
  }
  throw new Error(`mode must be "encode" or "decode", got "${i.mode}".`);
}

export function urlEncoderDecoder(i: Inputs): HandlerResult {
  const mode = String(i.mode ?? "encode").toLowerCase();
  const text = str(i.text, "text");
  if (mode === "encode") return { result: encodeURIComponent(text) };
  if (mode === "decode") {
    try {
      return { result: decodeURIComponent(text) };
    } catch {
      throw new Error("Invalid percent-encoded URL: bad escape sequence (e.g. a lone %).");
    }
  }
  throw new Error(`mode must be "encode" or "decode", got "${i.mode}".`);
}

export function timestampConverter(i: Inputs): HandlerResult {
  const raw = i.input;
  if (raw === undefined || raw === null || raw === "") throw new Error('"input" is required: a unix timestamp, an ISO date, a date string, or "now".');
  const s = String(raw).trim();
  if (s.toLowerCase() === "now") {
    const now = new Date();
    return { result: `Now: ${now.toISOString()}\nUnix seconds: ${Math.floor(now.getTime() / 1000)}\nUnix milliseconds: ${now.getTime()}\nLocal: ${now.toString()}`, data: { iso: now.toISOString(), seconds: Math.floor(now.getTime() / 1000), ms: now.getTime() } };
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    const ms = Math.abs(n) >= 1e12 ? n : Math.abs(n) >= 1e9 ? n * 1000 : n * 1000;
    // Values below 1e9 are treated as seconds; 1e9..1e12 as seconds; >=1e12 as ms.
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) throw new Error(`"${s}" is not a valid timestamp.`);
    const unit = Math.abs(n) >= 1e12 ? "milliseconds" : "seconds";
    return { result: `Input: ${s} (${unit})\nISO: ${date.toISOString()}\nUTC: ${date.toUTCString()}\nUnix seconds: ${Math.floor(date.getTime() / 1000)}\nUnix milliseconds: ${date.getTime()}`, data: { iso: date.toISOString(), seconds: Math.floor(date.getTime() / 1000), ms: date.getTime() } };
  }
  const date = new Date(s);
  if (Number.isNaN(date.getTime())) throw new Error(`Could not parse "${s}" as a date. Try an ISO date like 2026-12-03T10:00:00Z or a unix timestamp.`);
  return { result: `Input: ${s}\nISO: ${date.toISOString()}\nUTC: ${date.toUTCString()}\nUnix seconds: ${Math.floor(date.getTime() / 1000)}\nUnix milliseconds: ${date.getTime()}`, data: { iso: date.toISOString(), seconds: Math.floor(date.getTime() / 1000), ms: date.getTime() } };
}

export function uuidGenerator(i: Inputs): HandlerResult {
  const count = Math.min(10, Math.max(1, Math.floor(optNum(i.count, 1))));
  const uuids = Array.from({ length: count }, () => randomUUID());
  return { result: uuids.join("\n"), data: uuids };
}

function lcsDiff(oldLines: string[], newLines: string[]): { added: string[]; removed: string[]; unchanged: string[]; formatted: string } {
  const m = oldLines.length;
  const n = newLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let a = m - 1; a >= 0; a--) {
    for (let b = n - 1; b >= 0; b--) {
      dp[a][b] = oldLines[a] === newLines[b] ? dp[a + 1][b + 1] + 1 : Math.max(dp[a + 1][b], dp[a][b + 1]);
    }
  }
  const added: string[] = [];
  const removed: string[] = [];
  const unchanged: string[] = [];
  const lines: string[] = [];
  let a = 0;
  let b = 0;
  while (a < m && b < n) {
    if (oldLines[a] === newLines[b]) {
      unchanged.push(oldLines[a]);
      lines.push(`  ${oldLines[a]}`);
      a++;
      b++;
    } else if (dp[a + 1][b] >= dp[a][b + 1]) {
      removed.push(oldLines[a]);
      lines.push(`- ${oldLines[a]}`);
      a++;
    } else {
      added.push(newLines[b]);
      lines.push(`+ ${newLines[b]}`);
      b++;
    }
  }
  while (a < m) { removed.push(oldLines[a]); lines.push(`- ${oldLines[a]}`); a++; }
  while (b < n) { added.push(newLines[b]); lines.push(`+ ${newLines[b]}`); b++; }
  return { added, removed, unchanged, formatted: lines.join("\n") };
}

export function diffChecker(i: Inputs): HandlerResult {
  const oldText = str(i.oldText ?? i.old, "oldText");
  const newText = str(i.newText ?? i.new, "newText");
  const d = lcsDiff(oldText.split("\n"), newText.split("\n"));
  const result = `Added: ${d.added.length} line(s)\nRemoved: ${d.removed.length} line(s)\nUnchanged: ${d.unchanged.length} line(s)\n\n${d.formatted || "(no lines)"}`;
  return { result, data: { added: d.added, removed: d.removed, unchanged: d.unchanged } };
}

export function regexTester(i: Inputs): HandlerResult {
  const pattern = str(i.pattern, "pattern");
  const flags = String(i.flags ?? "g");
  const text = str(i.text, "text");
  if (!/^[gimsuy]*$/.test(flags)) throw new Error(`Invalid regex flags "${flags}". Use a combination of g, i, m, s, u, y.`);
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g");
  } catch (e: any) {
    throw new Error(`Invalid regular expression: ${e.message}`);
  }
  const matches: { match: string; index: number; groups: (string | undefined)[] }[] = [];
  let m: RegExpExecArray | null;
  let guard = 0;
  while ((m = re.exec(text)) !== null && guard < 1000) {
    guard++;
    matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
    if (m[0] === "") re.lastIndex++;
  }
  if (matches.length === 0) return { result: "No matches found.", data: { count: 0, matches: [] } };
  const lines = matches.map((x, idx) => `#${idx + 1} "${x.match}" at index ${x.index}${x.groups.length ? ` — groups: ${x.groups.map((g) => JSON.stringify(g)).join(", ")}` : ""}`);
  return { result: `${matches.length} match(es):\n${lines.join("\n")}`, data: { count: matches.length, matches } };
}

function b64urlDecode(part: string): string {
  const padded = part.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, "base64").toString("utf8");
}

export function jwtDecoder(i: Inputs): HandlerResult {
  const token = str(i.token, "token").trim();
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("A JWT must have 3 parts separated by dots (header.payload.signature).");
  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(b64urlDecode(parts[0]));
    payload = JSON.parse(b64urlDecode(parts[1]));
  } catch {
    throw new Error("Could not decode the JWT header/payload as Base64URL JSON. Check the token is complete.");
  }
  const result = `Header:\n${JSON.stringify(header, null, 2)}\n\nPayload:\n${JSON.stringify(payload, null, 2)}\n\nSignature: ${parts[2].slice(0, 12)}… (not verified — decoding a JWT does not check its signature or trust it.)`;
  return { result, data: { header, payload } };
}

function cronField(v: unknown, min: number, max: number, name: string): string {
  if (v === undefined || v === null || v === "") return "*";
  const s = String(v).trim();
  if (s === "*") return "*";
  const parts = s.split(",");
  for (const part of parts) {
    const range = part.split("-");
    const step = part.split("/");
    if (step.length === 2) {
      const base = step[0];
      const stepN = Number(step[1]);
      if (!Number.isInteger(stepN) || stepN < 1) throw new Error(`"${name}" step must be a positive integer.`);
      if (base !== "*" && !/^\d+$/.test(base)) throw new Error(`"${name}" value "${part}" is invalid.`);
      continue;
    }
    if (range.length === 2) {
      const lo = Number(range[0]);
      const hi = Number(range[1]);
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) {
        throw new Error(`"${name}" range ${part} is outside ${min}-${max}.`);
      }
      continue;
    }
    const n = Number(part);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`"${name}" must be * or a number/range in ${min}-${max}, got "${part}".`);
  }
  return s;
}

export function cronExpressionBuilder(i: Inputs): HandlerResult {
  const minute = cronField(i.minute, 0, 59, "minute");
  const hour = cronField(i.hour, 0, 23, "hour");
  const day = cronField(i.day, 1, 31, "day");
  const month = cronField(i.month, 1, 12, "month");
  const weekday = cronField(i.weekday, 0, 7, "weekday");
  const cron = `${minute} ${hour} ${day} ${month} ${weekday}`;
  const describe = (f: string, unit: string) =>
    f === "*" ? `every ${unit}` : `at ${unit} ${f}`;
  return {
    result: `Cron: ${cron}\n\nField order: minute hour day-of-month month day-of-week\nMinute: ${describe(minute, "minute")}\nHour: ${describe(hour, "hour")}\nDay of month: ${describe(day, "day")}\nMonth: ${describe(month, "month")}\nWeekday: ${describe(weekday, "weekday")} (0 and 7 = Sunday)`,
    data: { cron },
  };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();

export function colorConverter(i: Inputs): HandlerResult {
  const input = str(i.input, "input").trim();
  let r: number;
  let g: number;
  let b: number;
  const hexMatch = input.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  const rgbMatch = input.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  const hslMatch = input.match(/^hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%/);
  if (hexMatch) {
    let h = hexMatch[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else if (rgbMatch) {
    [r, g, b] = [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    if ([r, g, b].some((v) => v > 255)) throw new Error("RGB values must be 0-255.");
  } else if (hslMatch) {
    const h = Number(hslMatch[1]);
    const s = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (h > 360 || s > 100 || l > 100) throw new Error("HSL values must be H 0-360, S 0-100%, L 0-100%.");
    [r, g, b] = hslToRgb(h, s, l);
  } else {
    throw new Error(`Could not parse "${input}". Use HEX like #FF4925, RGB like rgb(255,73,37), or HSL like hsl(12,100%,57%).`);
  }
  const [h, s, l] = rgbToHsl(r, g, b);
  return {
    result: `HEX: ${toHex(r, g, b)}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${h}, ${s}%, ${l}%)`,
    data: { hex: toHex(r, g, b), rgb: [r, g, b], hsl: [h, s, l] },
  };
}

export function unixPermissionsCalculator(i: Inputs): HandlerResult {
  const input = str(i.input, "input").trim();
  if (/^[0-7]{3,4}$/.test(input)) {
    const digits = input.slice(-3).split("");
    const names = ["owner", "group", "others"];
    const parts = digits.map((d, idx) => {
      const n = Number(d);
      const rwx = `${n & 4 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 1 ? "x" : "-"}`;
      return `${names[idx]} (${d}): ${rwx}`;
    });
    const rwx = digits.map((d) => { const n = Number(d); return `${n & 4 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 1 ? "x" : "-"}`; }).join("");
    return { result: `Octal: ${input}\nrwx: ${rwx}\n${parts.join("\n")}`, data: { octal: input, rwx } };
  }
  if (/^[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/.test(input)) {
    const octal = [0, 1, 2].map((g) => {
      const seg = input.slice(g * 3, g * 3 + 3);
      return (seg[0] === "r" ? 4 : 0) + (seg[1] === "w" ? 2 : 0) + (seg[2] === "x" ? 1 : 0);
    }).join("");
    return { result: `rwx: ${input}\nOctal: ${octal}\nOwner: ${input.slice(0, 3)}, Group: ${input.slice(3, 6)}, Others: ${input.slice(6, 9)}`, data: { octal, rwx: input } };
  }
  throw new Error(`Could not parse "${input}". Use octal like 755 or an rwx string like rwxr-xr-x.`);
}

const HTTP_STATUS: Record<number, [string, string]> = {
  100: ["Continue", "The server has received the request headers and the client should proceed to send the body."],
  101: ["Switching Protocols", "The server is switching protocols as requested by the client."],
  200: ["OK", "The request succeeded."],
  201: ["Created", "The request succeeded and a new resource was created."],
  202: ["Accepted", "The request was accepted for processing, but processing is not complete."],
  204: ["No Content", "The request succeeded but there is no content to return."],
  301: ["Moved Permanently", "The resource has permanently moved to a new URL."],
  302: ["Found", "The resource is temporarily at a different URL."],
  304: ["Not Modified", "The resource has not changed since the last request — use the cached copy."],
  307: ["Temporary Redirect", "The resource is temporarily at a different URL, and the same method must be used."],
  308: ["Permanent Redirect", "The resource has permanently moved, and the same method must be used."],
  400: ["Bad Request", "The server cannot understand the request, usually because of invalid syntax."],
  401: ["Unauthorized", "Authentication is required — log in or provide valid credentials."],
  403: ["Forbidden", "The server understood the request but refuses to authorize it."],
  404: ["Not Found", "The requested resource does not exist on this server."],
  405: ["Method Not Allowed", "The method (GET, POST, etc.) is not allowed for this resource."],
  408: ["Request Timeout", "The server timed out waiting for the request."],
  409: ["Conflict", "The request conflicts with the current state of the resource."],
  410: ["Gone", "The resource is permanently gone."],
  413: ["Content Too Large", "The request body is too large for the server."],
  415: ["Unsupported Media Type", "The media type of the request is not supported."],
  418: ["I'm a teapot", "A joke status code from RFC 2324 — the server refuses to brew coffee."],
  422: ["Unprocessable Content", "The server understands the content type but cannot process the instructions."],
  429: ["Too Many Requests", "The client has sent too many requests in a short time — slow down."],
  500: ["Internal Server Error", "The server hit an unexpected error it does not know how to handle."],
  501: ["Not Implemented", "The server does not support the requested functionality."],
  502: ["Bad Gateway", "The server got an invalid response from an upstream server."],
  503: ["Service Unavailable", "The server is temporarily unable to handle the request, often due to overload or maintenance."],
  504: ["Gateway Timeout", "An upstream server did not respond in time."],
};

export function httpStatusCodeLookup(i: Inputs): HandlerResult {
  const code = Math.floor(num(i.code, "code"));
  const found = HTTP_STATUS[code];
  if (!found) {
    const cls = Math.floor(code / 100);
    const clsName: Record<number, string> = { 1: "Informational", 2: "Success", 3: "Redirection", 4: "Client error", 5: "Server error" };
    throw new Error(`${code} is not in the lookup table. It is a ${clsName[cls] ?? "unknown"} response (class ${cls}xx). Try a common code like 200, 404 or 500.`);
  }
  return { result: `${code} ${found[0]}\n${found[1]}`, data: { code, name: found[0], meaning: found[1] } };
}

export function passwordGenerator(i: Inputs): HandlerResult {
  const length = Math.min(128, Math.max(4, Math.floor(optNum(i.length, 16))));
  const useUpper = i.uppercase !== false;
  const useLower = i.lowercase !== false;
  const useDigits = i.digits !== false;
  const useSymbols = i.symbols !== false;
  const sets: string[] = [];
  if (useLower) sets.push("abcdefghijklmnopqrstuvwxyz");
  if (useUpper) sets.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  if (useDigits) sets.push("0123456789");
  if (useSymbols) sets.push("!@#$%^&*()-_=+[]{};:,.<>?");
  if (sets.length === 0) throw new Error("At least one character set must be enabled.");
  const all = sets.join("");
  const chars: string[] = [];
  // Guarantee at least one character from each selected set.
  for (const set of sets) chars.push(set[randomInt(set.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let k = chars.length - 1; k > 0; k--) {
    const j = randomInt(k + 1);
    [chars[k], chars[j]] = [chars[j], chars[k]];
  }
  return { result: chars.join(""), data: { length } };
}

const SQL_KEYWORDS = ["SELECT", "FROM", "WHERE", "AND", "OR", "NOT", "IN", "IS", "NULL", "AS", "ON", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER", "GROUP", "BY", "ORDER", "HAVING", "LIMIT", "OFFSET", "INSERT", "INTO", "VALUES", "UPDATE", "SET", "DELETE", "CREATE", "TABLE", "DROP", "DISTINCT", "UNION", "ALL", "BETWEEN", "LIKE", "CASE", "WHEN", "THEN", "ELSE", "END", "ASC", "DESC"];

export function sqlFormatter(i: Inputs): HandlerResult {
  const sql = str(i.sql, "sql").replace(/\s+/g, " ").trim();
  let out = sql;
  for (const kw of SQL_KEYWORDS) {
    out = out.replace(new RegExp(`\\b${kw}\\b`, "gi"), kw);
  }
  for (const clause of ["SELECT", "FROM", "WHERE", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "JOIN", "UNION"]) {
    out = out.replace(new RegExp(`\\b${clause}\\b`, "g"), `\n${clause}`);
  }
  out = out.replace(/,\s*/g, ",\n  ").replace(/\n\s*\n/g, "\n").trim();
  if (!out.endsWith(";")) out += ";";
  return { result: out };
}

export function sqlQueryBuilder(i: Inputs): HandlerResult {
  const table = str(i.table, "table").trim();
  if (!/^[A-Za-z_][A-Za-z0-9_.$]*$/.test(table)) throw new Error(`"${table}" is not a valid table name.`);
  const cols = Array.isArray(i.columns) ? i.columns : String(i.columns ?? "*").split(",").map((c: string) => c.trim()).filter(Boolean);
  if (cols.length === 0) throw new Error("At least one column is required (or '*').");
  let sql = `SELECT ${cols.join(", ")} FROM ${table}`;
  if (i.where) sql += `\nWHERE ${String(i.where).trim()}`;
  if (i.orderBy) sql += `\nORDER BY ${String(i.orderBy).trim()}${i.orderDirection ? ` ${String(i.orderDirection).toUpperCase() === "DESC" ? "DESC" : "ASC"}` : ""}`;
  if (i.limit !== undefined && i.limit !== null && i.limit !== "") sql += `\nLIMIT ${Math.floor(num(i.limit, "limit"))}`;
  return { result: sql + ";", data: { sql: sql + ";" } };
}

export function hashGenerator(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const algo = String(i.algorithm ?? "sha256").toLowerCase();
  const algos = algo === "all" ? ["md5", "sha1", "sha256", "sha512"] : [algo];
  for (const a of algos) {
    if (!["md5", "sha1", "sha256", "sha512"].includes(a)) throw new Error(`Unknown algorithm "${a}". Use md5, sha1, sha256, sha512 or all.`);
  }
  const lines = algos.map((a) => `${a.toUpperCase()}: ${createHash(a).update(text, "utf8").digest("hex")}`);
  return { result: lines.join("\n"), data: Object.fromEntries(algos.map((a) => [a, createHash(a).update(text, "utf8").digest("hex")])) };
}

export function htmlCssJsMinifier(i: Inputs): HandlerResult {
  const code = str(i.code, "code");
  const lang = String(i.language ?? "js").toLowerCase();
  let out = code;
  if (lang === "html") {
    out = out.replace(/<!--[\s\S]*?-->/g, "");
  } else {
    out = out.replace(/\/\*[\s\S]*?\*\//g, "");
    if (lang === "js") out = out.replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  }
  out = out.replace(/\s+/g, " ").replace(/\s*([{};:,=()<>[\]])\s*/g, "$1").trim();
  const saved = code.length - out.length;
  const pct = code.length ? Math.round((saved / code.length) * 100) : 0;
  return { result: `${out}\n\n— Minified: ${code.length} → ${out.length} characters (${saved} saved, ${pct}%).`, data: { minified: out, originalLength: code.length, minifiedLength: out.length } };
}

export function cssFormatterBeautifier(i: Inputs): HandlerResult {
  const css = str(i.css, "css");
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();
  const blocks: string[] = [];
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = ruleRe.exec(clean)) !== null) {
    const selector = m[1].trim();
    const decls = m[2]
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const colon = d.indexOf(":");
        if (colon === -1) return `${d};`;
        return `${d.slice(0, colon).trim()}: ${d.slice(colon + 1).trim()};`;
      });
    blocks.push(`${selector} {\n${decls.map((d) => `  ${d}`).join("\n")}\n}`);
  }
  if (blocks.length === 0) throw new Error("Could not parse the CSS. Use rules like \"body { color: red; margin: 0 }\".");
  return { result: blocks.join("\n") };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function metaTagGenerator(i: Inputs): HandlerResult {
  const title = str(i.title, "title");
  const description = i.description ? String(i.description) : "";
  const author = i.author ? String(i.author) : "";
  const keywords = i.keywords ? String(i.keywords) : "";
  const url = i.url ? String(i.url) : "";
  const image = i.image ? String(i.image) : "";
  const tags: string[] = [`<title>${escapeHtml(title)}</title>`];
  if (description) tags.push(`<meta name="description" content="${escapeHtml(description)}">`);
  if (author) tags.push(`<meta name="author" content="${escapeHtml(author)}">`);
  if (keywords) tags.push(`<meta name="keywords" content="${escapeHtml(keywords)}">`);
  tags.push(`<meta property="og:title" content="${escapeHtml(title)}">`);
  if (description) tags.push(`<meta property="og:description" content="${escapeHtml(description)}">`);
  if (url) tags.push(`<meta property="og:url" content="${escapeHtml(url)}">`);
  if (image) tags.push(`<meta property="og:image" content="${escapeHtml(image)}">`);
  tags.push(`<meta name="twitter:card" content="summary_large_image">`);
  tags.push(`<meta name="twitter:title" content="${escapeHtml(title)}">`);
  if (description) tags.push(`<meta name="twitter:description" content="${escapeHtml(description)}">`);
  if (image) tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}">`);
  return { result: tags.join("\n") };
}

export function slugGenerator(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const slug = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) throw new Error("The text contains no letters or numbers to make a slug from.");
  return { result: slug };
}

export function utmLinkBuilder(i: Inputs): HandlerResult {
  const urlStr = str(i.url, "url");
  const source = str(i.source, "source");
  let url: URL;
  try {
    url = new URL(urlStr);
  } catch {
    throw new Error(`"${urlStr}" is not a valid URL. Include https:// at the start.`);
  }
  url.searchParams.set("utm_source", source);
  if (i.medium) url.searchParams.set("utm_medium", String(i.medium));
  if (i.campaign) url.searchParams.set("utm_campaign", String(i.campaign));
  if (i.term) url.searchParams.set("utm_term", String(i.term));
  if (i.content) url.searchParams.set("utm_content", String(i.content));
  return { result: url.toString(), data: { url: url.toString() } };
}

export function qrCodeGenerator(i: Inputs): HandlerResult {
  const data = str(i.data, "data");
  const size = Math.min(1000, Math.max(100, Math.floor(optNum(i.size, 512))));
  const imageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}`;
  return {
    result: `QR code image URL (${size}x${size}):\n${imageUrl}\n\nOpen the URL to see or download the QR code for: ${data}`,
    data: { imageUrl, data, size },
  };
}

export const DEV_HANDLERS: Record<string, (inputs: Inputs) => HandlerResult> = {
  "json-formatter": jsonFormatter,
  "base64-encode-decode": base64EncodeDecode,
  "url-encoder-decoder": urlEncoderDecoder,
  "timestamp-converter": timestampConverter,
  "uuid-generator": uuidGenerator,
  "diff-checker": diffChecker,
  "regex-tester": regexTester,
  "jwt-decoder": jwtDecoder,
  "cron-expression-builder": cronExpressionBuilder,
  "color-converter": colorConverter,
  "unix-permissions-calculator": unixPermissionsCalculator,
  "http-status-code-lookup": httpStatusCodeLookup,
  "password-generator": passwordGenerator,
  "sql-formatter": sqlFormatter,
  "sql-query-builder": sqlQueryBuilder,
  "hash-generator": hashGenerator,
  "html-css-js-minifier": htmlCssJsMinifier,
  "css-formatter-beautifier": cssFormatterBeautifier,
  "meta-tag-generator": metaTagGenerator,
  "slug-generator": slugGenerator,
  "utm-link-builder": utmLinkBuilder,
  "qr-code-generator": qrCodeGenerator,
};
