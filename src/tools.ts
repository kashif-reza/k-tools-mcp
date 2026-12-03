// Registry of the 51 Phase 1 (Tier A) tools.
// Live apps are React SPAs using HashRouter with routes /tool/:slug,
// so the per-tool deep link is <site>/#/tool/<slug> (verified in App.tsx).

export type Category = "developer-tools" | "data-tools" | "student-tools" | "business-tools";

export const SITES: Record<Category, string> = {
  "developer-tools": "https://developer-tools-lake.vercel.app",
  "data-tools": "https://data-tools-three.vercel.app",
  "student-tools": "https://student-tools-plum.vercel.app",
  "business-tools": "https://business-tools-sandy.vercel.app",
};

export interface ToolDef {
  slug: string;
  name: string;
  category: Category;
  description: string;
  inputs: string;
  exampleInputs: Record<string, unknown>;
}

export function liveUrl(tool: ToolDef): string {
  return `${SITES[tool.category]}/#/tool/${tool.slug}`;
}

export const TOOLS: ToolDef[] = [
  // ---- Developer tools (22) ----
  { slug: "json-formatter", name: "JSON Formatter", category: "developer-tools", description: "Pretty-print JSON with 2-space indentation, or report the exact parse error for invalid JSON.", inputs: "{ input: JSON text (string) }", exampleInputs: { input: '{"name":"kashif","tools":82}' } },
  { slug: "base64-encode-decode", name: "Base64 Encode / Decode", category: "developer-tools", description: "Encode text to Base64 or decode Base64 back to text.", inputs: "{ mode: 'encode' | 'decode', text: string }", exampleInputs: { mode: "encode", text: "Hello K. Tools" } },
  { slug: "url-encoder-decoder", name: "URL Encoder / Decoder", category: "developer-tools", description: "Percent-encode a URL or decode a percent-encoded URL.", inputs: "{ mode: 'encode' | 'decode', text: string }", exampleInputs: { mode: "encode", text: "https://example.com/search?q=hello world&lang=en" } },
  { slug: "timestamp-converter", name: "Timestamp Converter", category: "developer-tools", description: "Convert between Unix timestamps (seconds or milliseconds), ISO dates and readable dates.", inputs: "{ input: unix seconds, unix milliseconds, ISO date, or date string; or 'now' }", exampleInputs: { input: "1700000000" } },
  { slug: "uuid-generator", name: "UUID Generator", category: "developer-tools", description: "Generate random UUID v4 values, 1 to 10 at a time.", inputs: "{ count: 1-10 (default 1) }", exampleInputs: { count: 3 } },
  { slug: "diff-checker", name: "Diff Checker", category: "developer-tools", description: "Compare two texts line by line and list added, removed and unchanged lines.", inputs: "{ oldText: string, newText: string }", exampleInputs: { oldText: "apple\nbanana\ncherry", newText: "apple\nblueberry\ncherry" } },
  { slug: "regex-tester", name: "Regex Tester", category: "developer-tools", description: "Test a regular expression against text and show every match with its index and capture groups.", inputs: "{ pattern: string, flags: string (e.g. 'gi'), text: string }", exampleInputs: { pattern: "\\d+", flags: "g", text: "Order 42 has 3 items and costs 99 dollars" } },
  { slug: "jwt-decoder", name: "JWT Decoder", category: "developer-tools", description: "Decode a JWT header and payload. The signature is NOT verified — decoding only proves nothing about trust.", inputs: "{ token: string }", exampleInputs: { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6Ikthc2hpZiJ9.4Adcj3UFYzPUVaVF43FmMab6RlaQD8A9V8wFzzht-KQ" } },
  { slug: "cron-expression-builder", name: "Cron Expression Builder", category: "developer-tools", description: "Build a cron expression from minute, hour, day of month, month and weekday, with range validation.", inputs: "{ minute, hour, day, month, weekday: numbers or '*' (defaults '*') }", exampleInputs: { minute: 30, hour: 9, day: "*", month: "*", weekday: "1-5" } },
  { slug: "color-converter", name: "Color Converter", category: "developer-tools", description: "Convert a colour between HEX, RGB and HSL.", inputs: "{ input: hex like '#FF4925', 'rgb(255,73,37)' or 'hsl(12,100%,57%)' }", exampleInputs: { input: "#FF4925" } },
  { slug: "unix-permissions-calculator", name: "Unix Permissions Calculator", category: "developer-tools", description: "Convert between octal permissions (e.g. 755) and rwx strings (e.g. rwxr-xr-x), both directions.", inputs: "{ input: octal like '755' or rwx string like 'rwxr-xr-x' }", exampleInputs: { input: "755" } },
  { slug: "http-status-code-lookup", name: "HTTP Status Code Lookup", category: "developer-tools", description: "Look up an HTTP status code and get its name and plain-English meaning.", inputs: "{ code: number, e.g. 404 }", exampleInputs: { code: 404 } },
  { slug: "password-generator", name: "Password Generator", category: "developer-tools", description: "Generate a cryptographically random password with chosen length and character sets.", inputs: "{ length (default 16), uppercase, lowercase, digits, symbols: booleans }", exampleInputs: { length: 16, uppercase: true, lowercase: true, digits: true, symbols: true } },
  { slug: "sql-formatter", name: "SQL Formatter", category: "developer-tools", description: "Tidy SQL by uppercasing keywords and putting major clauses on their own lines.", inputs: "{ sql: string }", exampleInputs: { sql: "select id, name from users where age > 18 order by name limit 10" } },
  { slug: "sql-query-builder", name: "SQL Query Builder", category: "developer-tools", description: "Build a SELECT statement from a table, columns, WHERE conditions, ordering and a limit.", inputs: "{ table, columns: string[] or comma string, where?, orderBy?, orderDirection?, limit? }", exampleInputs: { table: "users", columns: ["id", "name"], where: "age > 18", orderBy: "name", limit: 10 } },
  { slug: "hash-generator", name: "Hash Generator", category: "developer-tools", description: "Hash text with MD5, SHA-1, SHA-256 or SHA-512 (or all four at once).", inputs: "{ text: string, algorithm: 'md5' | 'sha1' | 'sha256' | 'sha512' | 'all' }", exampleInputs: { text: "hello", algorithm: "sha256" } },
  { slug: "html-css-js-minifier", name: "HTML / CSS / JS Minifier", category: "developer-tools", description: "Minify HTML, CSS or JavaScript by stripping comments and collapsing whitespace.", inputs: "{ code: string, language: 'html' | 'css' | 'js' }", exampleInputs: { code: "/* hi */\nbody {\n  color: red;\n}", language: "css" } },
  { slug: "css-formatter-beautifier", name: "CSS Formatter & Beautifier", category: "developer-tools", description: "Format messy CSS with proper indentation and one declaration per line.", inputs: "{ css: string }", exampleInputs: { css: "body{color:red;margin:0}h1{font-size:2rem}" } },
  { slug: "meta-tag-generator", name: "Meta Tag Generator", category: "developer-tools", description: "Generate HTML meta tags (title, description, author, keywords, Open Graph, Twitter) from page details.", inputs: "{ title, description?, author?, keywords?, url?, image? }", exampleInputs: { title: "K. Tools", description: "82 free browser tools", url: "https://feature-hub-theta.vercel.app" } },
  { slug: "slug-generator", name: "Slug Generator", category: "developer-tools", description: "Turn any text into a clean URL slug: lowercase, words joined with hyphens.", inputs: "{ text: string }", exampleInputs: { text: "Hello World! My First Blog Post" } },
  { slug: "utm-link-builder", name: "UTM Link Builder", category: "developer-tools", description: "Add UTM tracking parameters (source, medium, campaign, term, content) to a URL.", inputs: "{ url, source, medium?, campaign?, term?, content? }", exampleInputs: { url: "https://example.com/tools", source: "youtube", medium: "shorts", campaign: "k-tools" } },
  { slug: "qr-code-generator", name: "QR Code Generator", category: "developer-tools", description: "Get a QR code image URL for any text or link (image is rendered by the api.qrserver.com service).", inputs: "{ data: string, size?: number (default 512) }", exampleInputs: { data: "https://feature-hub-theta.vercel.app", size: 512 } },

  // ---- Data tools, text (12) ----
  { slug: "word-character-counter", name: "Word & Character Counter", category: "data-tools", description: "Count words, characters, characters without spaces, sentences, paragraphs and reading time.", inputs: "{ text: string }", exampleInputs: { text: "Hello world. This is a short test." } },
  { slug: "case-converter", name: "Case Converter", category: "data-tools", description: "Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case, kebab-case or PascalCase.", inputs: "{ text: string, case: 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'snake' | 'kebab' | 'pascal' }", exampleInputs: { text: "hello world from kashif", case: "title" } },
  { slug: "remove-line-breaks", name: "Remove Line Breaks", category: "data-tools", description: "Remove line breaks from text, replacing them with a space or a chosen separator.", inputs: "{ text: string, replacement?: string (default ' ') }", exampleInputs: { text: "line one\nline two\nline three" } },
  { slug: "find-replace-text", name: "Find & Replace Text", category: "data-tools", description: "Replace all occurrences of a word or phrase in text and count how many were replaced.", inputs: "{ text, find, replace, caseSensitive?: boolean (default false) }", exampleInputs: { text: "The cat sat on the cat mat", find: "cat", replace: "dog" } },
  { slug: "text-sorter", name: "Text Sorter", category: "data-tools", description: "Sort lines of text A-Z or Z-A, optionally ignoring case.", inputs: "{ text: string, order: 'asc' | 'desc' (default 'asc'), ignoreCase?: boolean }", exampleInputs: { text: "banana\nApple\ncherry", order: "asc" } },
  { slug: "duplicate-line-remover", name: "Duplicate Line Remover", category: "data-tools", description: "Remove duplicate lines, keeping the first occurrence and the original order, and count how many were removed.", inputs: "{ text: string, caseSensitive?: boolean (default false) }", exampleInputs: { text: "apple\nbanana\napple\ncherry\nbanana" } },
  { slug: "lorem-ipsum-generator", name: "Lorem Ipsum Generator", category: "data-tools", description: "Generate classic Lorem Ipsum placeholder text by paragraphs or sentences.", inputs: "{ paragraphs?: number (default 3), sentencesPerParagraph?: number (default 4) }", exampleInputs: { paragraphs: 2, sentencesPerParagraph: 3 } },
  { slug: "markdown-to-html", name: "Markdown to HTML", category: "data-tools", description: "Convert Markdown to HTML: headings, bold, italic, links, lists, code blocks and inline code.", inputs: "{ markdown: string }", exampleInputs: { markdown: "# Hello\n\nThis is **bold** and *italic* with a [link](https://example.com)." } },
  { slug: "html-to-markdown", name: "HTML to Markdown", category: "data-tools", description: "Convert simple HTML (headings, bold, italic, links, lists, paragraphs) to Markdown.", inputs: "{ html: string }", exampleInputs: { html: "<h1>Hello</h1><p>This is <strong>bold</strong> and a <a href=\"https://example.com\">link</a>.</p>" } },
  { slug: "markdown-editor-preview", name: "Markdown Editor & Preview", category: "data-tools", description: "Preview Markdown as HTML and get its word and character counts at the same time.", inputs: "{ markdown: string }", exampleInputs: { markdown: "# Title\n\nSome **preview** text here." } },
  { slug: "citation-generator", name: "Citation Generator", category: "data-tools", description: "Build a citation in APA, MLA or Chicago style from author, title, year, publisher and URL.", inputs: "{ style: 'apa' | 'mla' | 'chicago', author, title, year?, publisher?, url? }", exampleInputs: { style: "apa", author: "Kashif Reza", title: "Free Browser Tools", year: 2026, publisher: "K. Tools", url: "https://feature-hub-theta.vercel.app" } },
  { slug: "excel-formula-helper", name: "Excel Formula Helper", category: "data-tools", description: "Get an Excel formula with an explanation: XLOOKUP, VLOOKUP, INDEX+MATCH, SUMIFS, COUNTIFS, IF, TEXTJOIN, DATEDIF, PMT or percentage change.", inputs: "{ formula: 'xlookup' | 'vlookup' | 'index-match' | 'sumifs' | 'countifs' | 'if-condition' | 'textjoin' | 'datedif' | 'pmt-loan' | 'percentage-change', params?: object of named values }", exampleInputs: { formula: "vlookup", params: { lookup_value: "A2", table_array: "Sheet2!A:B", col_index: 2 } } },

  // ---- Student tools (10) ----
  { slug: "examsprint-study-planner", name: "ExamSprint Study Planner", category: "student-tools", description: "Build a day-by-day study plan from your subjects, exam date and hours per day.", inputs: "{ subjects: string[] or [{name, priority?}], examDate: 'YYYY-MM-DD', hoursPerDay?: number (default 3), startDate?: 'YYYY-MM-DD' }", exampleInputs: { subjects: ["Math", "Physics", "English"], examDate: "2026-12-20", hoursPerDay: 3 } },
  { slug: "cgpa-calculator", name: "CGPA Calculator", category: "student-tools", description: "Calculate CGPA from courses with credits and grade points (or letter grades A-F).", inputs: "{ courses: [{credits, grade_point} or {credits, grade}] }", exampleInputs: { courses: [{ credits: 3, grade: "A" }, { credits: 3, grade_point: 3.5 }, { credits: 4, grade: "B" }] } },
  { slug: "gpa-calculator", name: "GPA Calculator", category: "student-tools", description: "Calculate semester GPA from courses with credits and grade points (or letter grades A-F).", inputs: "{ courses: [{credits, grade_point} or {credits, grade}] }", exampleInputs: { courses: [{ credits: 3, grade: "A" }, { credits: 3, grade: "B" }] } },
  { slug: "grade-calculator", name: "Grade Calculator", category: "student-tools", description: "Turn a score into a percentage and a letter grade (A-F).", inputs: "{ score: number, total?: number (default 100) }", exampleInputs: { score: 85, total: 100 } },
  { slug: "exam-countdown", name: "Exam Countdown", category: "student-tools", description: "Count down to an exam date in days, hours and minutes. Handles past dates.", inputs: "{ examDate: 'YYYY-MM-DD', examName?: string }", exampleInputs: { examDate: "2026-12-20", examName: "Final exam" } },
  { slug: "pomodoro-timer", name: "Pomodoro Timer", category: "student-tools", description: "Build a full Pomodoro session schedule from focus minutes, short/long breaks and cycles.", inputs: "{ focusMinutes?: 25, shortBreak?: 5, longBreak?: 15, cycles?: 4 }", exampleInputs: { focusMinutes: 25, shortBreak: 5, longBreak: 15, cycles: 4 } },
  { slug: "scientific-calculator", name: "Scientific Calculator", category: "student-tools", description: "Evaluate a maths expression safely: + - * / ^ % sqrt sin cos tan log ln abs, pi and e. No code execution.", inputs: "{ expression: string }", exampleInputs: { expression: "sqrt(16) + 2^3 * sin(0)" } },
  { slug: "equation-solver", name: "Equation Solver", category: "student-tools", description: "Solve a linear equation ax + b = 0 or a quadratic ax^2 + bx + c = 0 with real roots.", inputs: "{ a, b, c?: number }", exampleInputs: { a: 1, b: -5, c: 6 } },
  { slug: "habit-tracker", name: "Habit Tracker", category: "student-tools", description: "Make a habit checklist table for 7 or 30 days starting from a date.", inputs: "{ habits: string[], days?: 7 | 30 (default 7), startDate?: 'YYYY-MM-DD' }", exampleInputs: { habits: ["Read 20 pages", "Exercise"], days: 7 } },
  { slug: "project-timeline-generator", name: "Project Timeline Generator", category: "student-tools", description: "Turn a list of tasks with durations into a project timeline with start and end dates.", inputs: "{ project: string, startDate: 'YYYY-MM-DD', tasks: [{name, days}] }", exampleInputs: { project: "Science project", startDate: "2026-12-04", tasks: [{ name: "Research", days: 3 }, { name: "Build", days: 5 }, { name: "Present", days: 1 }] } },

  // ---- Business tools (7) ----
  { slug: "invoice-generator", name: "Invoice Generator", category: "business-tools", description: "Generate a formatted invoice from a client, line items and tax rate, with subtotal, tax and total.", inputs: "{ client: string, items: [{desc, qty, price}], taxPercent?: number (default 0), invoiceNumber?, date? }", exampleInputs: { client: "ABC Ltd", items: [{ desc: "Website design", qty: 1, price: 500 }, { desc: "Hosting", qty: 12, price: 10 }], taxPercent: 10 } },
  { slug: "quotation-generator", name: "Quotation Generator", category: "business-tools", description: "Generate a formatted quotation (quote) from a client, line items and tax rate.", inputs: "{ client: string, items: [{desc, qty, price}], taxPercent?: number (default 0), quoteNumber?, date? }", exampleInputs: { client: "ABC Ltd", items: [{ desc: "Logo design", qty: 1, price: 200 }], taxPercent: 5 } },
  { slug: "tax-calculator", name: "Tax Calculator", category: "business-tools", description: "Calculate tax on an amount at a percentage rate, and the net amount after tax.", inputs: "{ amount: number, rate: number (percent) }", exampleInputs: { amount: 1000, rate: 15 } },
  { slug: "percentage-discount-calculator", name: "Percentage & Discount Calculator", category: "business-tools", description: "Calculate the final price after a percentage discount and how much is saved.", inputs: "{ price: number, discountPercent: number }", exampleInputs: { price: 200, discountPercent: 25 } },
  { slug: "profit-margin-calculator", name: "Profit Margin Calculator", category: "business-tools", description: "Calculate profit margin and markup from cost and selling price.", inputs: "{ cost: number, price: number }", exampleInputs: { cost: 60, price: 100 } },
  { slug: "loan-emi-calculator", name: "Loan EMI Calculator", category: "business-tools", description: "Calculate the monthly EMI, total interest and total payment for a loan.", inputs: "{ principal: number, annualRate: number (percent), months: number }", exampleInputs: { principal: 100000, annualRate: 9, months: 24 } },
  { slug: "salary-calculator", name: "Salary Calculator", category: "business-tools", description: "Calculate net salary from basic pay plus allowances minus deductions and tax, with a breakdown.", inputs: "{ basic: number, allowances?: number or [{label, amount}], deductions?: number or [{label, amount}], tax?: number }", exampleInputs: { basic: 50000, allowances: 10000, deductions: 2000, tax: 3000 } },
];

export function findTool(slug: string): ToolDef | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function searchTools(query: string, category?: string): ToolDef[] {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  return TOOLS.filter((t) => {
    if (category && t.category !== category) return false;
    if (!q) return true;
    const hay = `${t.slug} ${t.name} ${t.description} ${t.category}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
