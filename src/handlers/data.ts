// Data-tools (text) handlers (12).
import type { HandlerResult, Inputs } from "./dev.js";

function str(v: unknown, name: string): string {
  if (typeof v !== "string" || v === "") throw new Error(`"${name}" is required and must be a non-empty string.`);
  return v;
}

export function wordCharacterCounter(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;
  const sentences = (text.match(/[^.!?]+[.!?]+/g) ?? []).length;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim() !== "").length || (text.trim() ? 1 : 0);
  const readingMins = Math.max(1, Math.ceil(words / 200));
  const result = `Words: ${words}\nCharacters: ${chars}\nCharacters (no spaces): ${charsNoSpaces}\nSentences: ${sentences}\nParagraphs: ${paragraphs}\nReading time: ~${readingMins} minute(s) (at 200 words per minute)`;
  return { result, data: { words, characters: chars, charactersNoSpaces: charsNoSpaces, sentences, paragraphs, readingTimeMinutes: readingMins } };
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function caseConverter(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const mode = String(i.case ?? i.mode ?? "title").toLowerCase();
  const words = text.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").split(/\s+/).filter(Boolean);
  let out: string;
  switch (mode) {
    case "upper": out = text.toUpperCase(); break;
    case "lower": out = text.toLowerCase(); break;
    case "title": out = titleCase(text); break;
    case "sentence": out = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase(); break;
    case "camel": out = words.map((w, idx) => (idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(""); break;
    case "snake": out = words.map((w) => w.toLowerCase()).join("_"); break;
    case "kebab": out = words.map((w) => w.toLowerCase()).join("-"); break;
    case "pascal": out = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(""); break;
    default: throw new Error(`Unknown case "${mode}". Use upper, lower, title, sentence, camel, snake, kebab or pascal.`);
  }
  return { result: out };
}

export function removeLineBreaks(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const replacement = i.replacement !== undefined ? String(i.replacement) : " ";
  const out = text.replace(/\r\n|\r|\n/g, replacement);
  return { result: out };
}

export function findReplaceText(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const find = str(i.find, "find");
  const replace = i.replace === undefined ? "" : String(i.replace);
  const caseSensitive = i.caseSensitive === true;
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, caseSensitive ? "g" : "gi");
  const matches = text.match(re);
  const count = matches ? matches.length : 0;
  const out = text.replace(re, replace);
  return { result: `${out}\n\n— ${count} replacement(s) made.`, data: { result: out, replacements: count } };
}

export function textSorter(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const order = String(i.order ?? "asc").toLowerCase();
  const ignoreCase = i.ignoreCase !== false;
  const lines = text.split("\n");
  const sorted = [...lines].sort((a, b) => {
    const x = ignoreCase ? a.toLowerCase() : a;
    const y = ignoreCase ? b.toLowerCase() : b;
    return x < y ? -1 : x > y ? 1 : 0;
  });
  if (order === "desc") sorted.reverse();
  else if (order !== "asc") throw new Error(`order must be "asc" or "desc", got "${order}".`);
  return { result: sorted.join("\n") };
}

export function duplicateLineRemover(i: Inputs): HandlerResult {
  const text = str(i.text, "text");
  const caseSensitive = i.caseSensitive === true;
  const seen = new Set<string>();
  const kept: string[] = [];
  let removed = 0;
  for (const line of text.split("\n")) {
    const key = caseSensitive ? line : line.toLowerCase();
    if (seen.has(key)) removed++;
    else { seen.add(key); kept.push(line); }
  }
  return { result: `${kept.join("\n")}\n\n— ${removed} duplicate line(s) removed, ${kept.length} unique line(s) kept in original order.`, data: { removed, kept: kept.length } };
}

const LOREM_SENTENCES = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
  "Curabitur pretium tincidunt lacus, nulla gravida orci a odio.",
  "Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.",
  "Integer in mauris eu nibh euismod gravida.",
  "Duis ac tellus et risus vulputate vehicula.",
  "Donec lobortis risus a elit, etiam tempor, ut ullamcorper velit nisi nec sem.",
  "Fusce euismod consequat ante, sed viverra risus interdum id.",
  "Phasellus a est, aenean tellus metus, bibendum sed, posuere ac, mattis non, nunc.",
];

export function loremIpsumGenerator(i: Inputs): HandlerResult {
  const paragraphs = Math.min(20, Math.max(1, Math.floor(Number(i.paragraphs ?? 3) || 3)));
  const per = Math.min(10, Math.max(1, Math.floor(Number(i.sentencesPerParagraph ?? 4) || 4)));
  const out: string[] = [];
  let idx = 0;
  for (let p = 0; p < paragraphs; p++) {
    const sentences: string[] = [];
    for (let s = 0; s < per; s++) sentences.push(LOREM_SENTENCES[idx++ % LOREM_SENTENCES.length]);
    out.push(sentences.join(" "));
  }
  return { result: out.join("\n\n") };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineMd(s: string): string {
  let out = escapeHtml(s);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/_([^_]+)_/g, "<em>$1</em>");
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return out;
}

export function markdownToHtml(md: string): string {
  const lines = md.split("\n");
  const html: string[] = [];
  let inCode = false;
  let codeBuf: string[] = [];
  let listType: "ul" | "ol" | null = null;
  const closeList = () => { if (listType) { html.push(`</${listType}>`); listType = null; } };
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inCode) { html.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`); codeBuf = []; inCode = false; }
      else { closeList(); inCode = true; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) { closeList(); html.push(`<h${heading[1].length}>${inlineMd(heading[2])}</h${heading[1].length}>`); continue; }
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      const type = ul ? "ul" : "ol";
      if (listType !== type) { closeList(); html.push(`<${type}>`); listType = type; }
      html.push(`<li>${inlineMd((ul ?? ol)![1])}</li>`);
      continue;
    }
    closeList();
    if (line.trim() === "") continue;
    html.push(`<p>${inlineMd(line)}</p>`);
  }
  closeList();
  if (inCode) html.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`);
  return html.join("\n");
}

export function markdownToHtmlHandler(i: Inputs): HandlerResult {
  const md = str(i.markdown, "markdown");
  return { result: markdownToHtml(md) };
}

export function htmlToMarkdown(i: Inputs): HandlerResult {
  let html = str(i.html, "html");
  html = html.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/gi, (_m, c) => `\n\`\`\`\n${c}\n\`\`\`\n`);
  html = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/gi, (_m, level, t) => `\n${"#".repeat(Number(level))} ${t.trim()}\n`);
  html = html.replace(/<strong>([\s\S]*?)<\/strong>/gi, "**$1**").replace(/<b>([\s\S]*?)<\/b>/gi, "**$1**");
  html = html.replace(/<em>([\s\S]*?)<\/em>/gi, "*$1*").replace(/<i>([\s\S]*?)<\/i>/gi, "*$1*");
  html = html.replace(/<code>([\s\S]*?)<\/code>/gi, "`$1`");
  html = html.replace(/<a\s+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)");
  html = html.replace(/<li>([\s\S]*?)<\/li>/gi, "- $1\n");
  html = html.replace(/<\/(ul|ol)>/gi, "\n").replace(/<(ul|ol)[^>]*>/gi, "");
  html = html.replace(/<br\s*\/?>/gi, "\n");
  html = html.replace(/<p>([\s\S]*?)<\/p>/gi, "$1\n\n");
  html = html.replace(/<[^>]+>/g, "");
  const out = html.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\n{3,}/g, "\n\n").trim();
  return { result: out };
}

export function markdownEditorPreview(i: Inputs): HandlerResult {
  const md = str(i.markdown, "markdown");
  const html = markdownToHtml(md);
  const words = md.trim() === "" ? 0 : md.trim().split(/\s+/).length;
  const result = `HTML preview:\n${html}\n\n— Words: ${words}, Characters: ${md.length}`;
  return { result, data: { html, words, characters: md.length } };
}

export function citationGenerator(i: Inputs): HandlerResult {
  const style = String(i.style ?? "apa").toLowerCase();
  const author = str(i.author, "author");
  const title = str(i.title, "title");
  const year = i.year ? String(i.year) : "n.d.";
  const publisher = i.publisher ? String(i.publisher) : "";
  const url = i.url ? String(i.url) : "";
  let out: string;
  if (style === "apa") {
    out = `${author} (${year}). ${title}.${publisher ? ` ${publisher}.` : ""}${url ? ` ${url}` : ""}`;
  } else if (style === "mla") {
    out = `${author}. "${title}."${publisher ? ` ${publisher},` : ""} ${year === "n.d." ? "" : `${year}.`}${url ? ` ${url}.` : ""}`.replace(/\s+/g, " ").trim();
  } else if (style === "chicago") {
    out = `${author}. ${year}. ${title}.${publisher ? ` ${publisher}.` : ""}${url ? ` ${url}.` : ""}`;
  } else {
    throw new Error(`Unknown style "${style}". Use apa, mla or chicago.`);
  }
  return { result: out };
}

interface FormulaDef {
  description: string;
  template: string;
  params: string[];
  build: (p: Record<string, string>) => string;
}

const FORMULAS: Record<string, FormulaDef> = {
  "xlookup": { description: "Search a column for a value and return the matching value from another column (the modern replacement for VLOOKUP).", template: "=XLOOKUP(lookup_value, lookup_array, return_array)", params: ["lookup_value", "lookup_array", "return_array"], build: (p) => `=XLOOKUP(${p.lookup_value}, ${p.lookup_array}, ${p.return_array})` },
  "vlookup": { description: "Search the first column of a table for a value and return a value from the same row.", template: "=VLOOKUP(lookup_value, table_array, col_index_num, FALSE)", params: ["lookup_value", "table_array", "col_index"], build: (p) => `=VLOOKUP(${p.lookup_value}, ${p.table_array}, ${p.col_index}, FALSE)` },
  "index-match": { description: "Look up a value with MATCH and return the matching cell with INDEX. Works for left lookups too.", template: "=INDEX(return_range, MATCH(lookup_value, lookup_range, 0))", params: ["lookup_value", "lookup_range", "return_range"], build: (p) => `=INDEX(${p.return_range}, MATCH(${p.lookup_value}, ${p.lookup_range}, 0))` },
  "sumifs": { description: "Add up numbers that meet one or more conditions.", template: "=SUMIFS(sum_range, criteria_range1, criteria1)", params: ["sum_range", "criteria_range", "criteria"], build: (p) => `=SUMIFS(${p.sum_range}, ${p.criteria_range}, ${p.criteria})` },
  "countifs": { description: "Count cells that meet one or more conditions.", template: "=COUNTIFS(criteria_range1, criteria1)", params: ["criteria_range", "criteria"], build: (p) => `=COUNTIFS(${p.criteria_range}, ${p.criteria})` },
  "if-condition": { description: "Return one value if a condition is true and another if it is false.", template: '=IF(condition, value_if_true, value_if_false)', params: ["condition", "value_if_true", "value_if_false"], build: (p) => `=IF(${p.condition}, ${p.value_if_true}, ${p.value_if_false})` },
  "textjoin": { description: "Combine text from several cells with a delimiter, skipping empty cells.", template: '=TEXTJOIN(delimiter, TRUE, range)', params: ["delimiter", "range"], build: (p) => `=TEXTJOIN(${p.delimiter}, TRUE, ${p.range})` },
  "datedif": { description: "Find the difference between two dates in days, months or years.", template: '=DATEDIF(start_date, end_date, "D")', params: ["start_date", "end_date", "unit"], build: (p) => `=DATEDIF(${p.start_date}, ${p.end_date}, ${p.unit ?? '"D"'})` },
  "pmt-loan": { description: "Calculate the monthly payment for a loan (PMT). Rate is the monthly interest rate.", template: "=PMT(rate, nper, pv)", params: ["rate", "nper", "pv"], build: (p) => `=PMT(${p.rate}, ${p.nper}, ${p.pv})` },
  "percentage-change": { description: "Calculate the percentage change from an old value to a new value.", template: "=(new_value - old_value) / old_value", params: ["new_value", "old_value"], build: (p) => `=(${p.new_value} - ${p.old_value}) / ${p.old_value}` },
};

export function excelFormulaHelper(i: Inputs): HandlerResult {
  const key = String(i.formula ?? "").toLowerCase().trim();
  const def = FORMULAS[key];
  if (!def) throw new Error(`Unknown formula "${key}". Use one of: ${Object.keys(FORMULAS).join(", ")}.`);
  const params: Record<string, string> = {};
  const given = (i.params ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(given)) params[k] = String(v);
  // Also accept top-level params (e.g. lookup_value passed directly).
  for (const p of def.params) if (params[p] === undefined && i[p] !== undefined) params[p] = String(i[p]);
  const missing = def.params.filter((p) => params[p] === undefined);
  if (missing.length > 0) {
    return { result: `${def.description}\n\nTemplate: ${def.template}\nNeeded values: ${def.params.join(", ")}\nMissing: ${missing.join(", ")} — pass them in "params" to get the finished formula.` };
  }
  const formula = def.build(params);
  return { result: `${def.description}\n\nFormula: ${formula}\n\nTemplate: ${def.template}`, data: { formula } };
}

export const DATA_HANDLERS: Record<string, (inputs: Inputs) => HandlerResult> = {
  "word-character-counter": wordCharacterCounter,
  "case-converter": caseConverter,
  "remove-line-breaks": removeLineBreaks,
  "find-replace-text": findReplaceText,
  "text-sorter": textSorter,
  "duplicate-line-remover": duplicateLineRemover,
  "lorem-ipsum-generator": loremIpsumGenerator,
  "markdown-to-html": markdownToHtmlHandler,
  "html-to-markdown": htmlToMarkdown,
  "markdown-editor-preview": markdownEditorPreview,
  "citation-generator": citationGenerator,
  "excel-formula-helper": excelFormulaHelper,
};
