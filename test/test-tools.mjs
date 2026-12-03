// Phase 1 test: one real case per tool (51 cases).
// Run with: npm test   (builds first, then runs this file)
// Exit code 0 only if ALL 51 pass.
import { runTool } from "../dist/src/handlers.js";
import { TOOLS } from "../dist/src/tools.js";

const cases = [
  // Developer (22)
  ["json-formatter", { input: '{"name":"kashif","tools":82}' }, (r) => r.includes('"name": "kashif"')],
  ["base64-encode-decode", { mode: "encode", text: "Hello K. Tools" }, (r) => r === "SGVsbG8gSy4gVG9vbHM="],
  ["url-encoder-decoder", { mode: "encode", text: "https://example.com/search?q=hello world" }, (r) => r.includes("hello%20world")],
  ["timestamp-converter", { input: "1700000000" }, (r) => r.includes("2023-11-14") && r.includes("Unix seconds: 1700000000")],
  ["uuid-generator", { count: 3 }, (r) => r.split("\n").length === 3 && /^[0-9a-f-]{36}$/.test(r.split("\n")[0])],
  ["diff-checker", { oldText: "apple\nbanana\ncherry", newText: "apple\nblueberry\ncherry" }, (r) => r.includes("Added: 1") && r.includes("Removed: 1")],
  ["regex-tester", { pattern: "\\d+", flags: "g", text: "Order 42 has 3 items and costs 99 dollars" }, (r) => r.includes("3 match(es)")],
  ["jwt-decoder", { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6Ikthc2hpZiJ9.4Adcj3UFYzPUVaVF43FmMab6RlaQD8A9V8wFzzht-KQ" }, (r) => r.includes('"name": "Kashif"')],
  ["cron-expression-builder", { minute: 30, hour: 9, weekday: "1-5" }, (r) => r.includes("Cron: 30 9 * * 1-5")],
  ["color-converter", { input: "#FF4925" }, (r) => r.includes("rgb(255, 73, 37)")],
  ["unix-permissions-calculator", { input: "755" }, (r) => r.includes("rwxr-xr-x")],
  ["http-status-code-lookup", { code: 404 }, (r) => r.includes("404 Not Found")],
  ["password-generator", { length: 16, uppercase: true, lowercase: true, digits: true, symbols: true }, (r) => r.length === 16],
  ["sql-formatter", { sql: "select id, name from users where age > 18 order by name limit 10" }, (r) => r.includes("SELECT") && r.includes("FROM")],
  ["sql-query-builder", { table: "users", columns: ["id", "name"], where: "age > 18", orderBy: "name", limit: 10 }, (r) => r.includes("SELECT id, name FROM users") && r.includes("LIMIT 10")],
  ["hash-generator", { text: "hello", algorithm: "sha256" }, (r) => r.includes("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824")],
  ["html-css-js-minifier", { code: "/* hi */\nbody {\n  color: red;\n}", language: "css" }, (r) => !r.includes("/*") && r.includes("body{color:red;}")],
  ["css-formatter-beautifier", { css: "body{color:red;margin:0}h1{font-size:2rem}" }, (r) => r.includes("body {") && r.includes("color: red;")],
  ["meta-tag-generator", { title: "K. Tools", description: "82 free browser tools", url: "https://feature-hub-theta.vercel.app" }, (r) => r.includes("<title>K. Tools</title>") && r.includes('og:title')],
  ["slug-generator", { text: "Hello World! My First Blog Post" }, (r) => r === "hello-world-my-first-blog-post"],
  ["utm-link-builder", { url: "https://example.com/tools", source: "youtube", medium: "shorts", campaign: "k-tools" }, (r) => r.includes("utm_source=youtube") && r.includes("utm_campaign=k-tools")],
  ["qr-code-generator", { data: "https://feature-hub-theta.vercel.app", size: 512 }, (r) => r.includes("https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=")],
  // Data text (12)
  ["word-character-counter", { text: "Hello world. This is a short test." }, (r) => r.includes("Words: 7") && r.includes("Characters: 34")],
  ["case-converter", { text: "hello world from kashif", case: "title" }, (r) => r === "Hello World From Kashif"],
  ["remove-line-breaks", { text: "line one\nline two\nline three" }, (r) => r === "line one line two line three"],
  ["find-replace-text", { text: "The cat sat on the cat mat", find: "cat", replace: "dog" }, (r) => r.includes("The dog sat on the dog mat") && r.includes("2 replacement(s)")],
  ["text-sorter", { text: "banana\nApple\ncherry", order: "asc" }, (r) => r === "Apple\nbanana\ncherry"],
  ["duplicate-line-remover", { text: "apple\nbanana\napple\ncherry\nbanana" }, (r) => r.includes("2 duplicate line(s) removed")],
  ["lorem-ipsum-generator", { paragraphs: 2, sentencesPerParagraph: 3 }, (r) => r.includes("Lorem ipsum dolor sit amet") && r.split("\n\n").length === 2],
  ["markdown-to-html", { markdown: "# Hello\n\nThis is **bold** and *italic* with a [link](https://example.com)." }, (r) => r.includes("<h1>Hello</h1>") && r.includes("<strong>bold</strong>")],
  ["html-to-markdown", { html: "<h1>Hello</h1><p>This is <strong>bold</strong> and a <a href=\"https://example.com\">link</a>.</p>" }, (r) => r.includes("# Hello") && r.includes("**bold**")],
  ["markdown-editor-preview", { markdown: "# Title\n\nSome **preview** text here." }, (r) => r.includes("<h1>Title</h1>") && r.includes("Words: 6")],
  ["citation-generator", { style: "apa", author: "Kashif Reza", title: "Free Browser Tools", year: 2026, publisher: "K. Tools", url: "https://feature-hub-theta.vercel.app" }, (r) => r.includes("Kashif Reza (2026). Free Browser Tools.")],
  ["excel-formula-helper", { formula: "vlookup", params: { lookup_value: "A2", table_array: "Sheet2!A:B", col_index: 2 } }, (r) => r.includes("=VLOOKUP(A2, Sheet2!A:B, 2, FALSE)")],
  // Student (10)
  ["examsprint-study-planner", { subjects: ["Math", "Physics", "English"], examDate: "2027-06-01", hoursPerDay: 3, startDate: "2026-12-04" }, (r) => r.includes("Study plan") && r.includes("Math")],
  ["cgpa-calculator", { courses: [{ credits: 3, grade: "A" }, { credits: 3, grade_point: 3.5 }, { credits: 4, grade: "B" }] }, (r) => r.includes("CGPA: 3.45")],
  ["gpa-calculator", { courses: [{ credits: 3, grade: "A" }, { credits: 3, grade: "B" }] }, (r) => r.includes("GPA: 3.50")],
  ["grade-calculator", { score: 85, total: 100 }, (r) => r.includes("Percentage: 85.0%") && r.includes("Grade: B")],
  ["exam-countdown", { examDate: "2027-06-01", examName: "Final exam" }, (r) => r.includes("remaining") && r.includes("Final exam")],
  ["pomodoro-timer", { focusMinutes: 25, shortBreak: 5, longBreak: 15, cycles: 4 }, (r) => r.includes("Total session time: 130 minutes")],
  ["scientific-calculator", { expression: "sqrt(16) + 2^3 * sin(0)" }, (r) => r.includes("= 4")],
  ["equation-solver", { a: 1, b: -5, c: 6 }, (r) => r.includes("x = 3") && r.includes("x = 2")],
  ["habit-tracker", { habits: ["Read 20 pages", "Exercise"], days: 7 }, (r) => r.includes("Read 20 pages") && r.includes("[ ]")],
  ["project-timeline-generator", { project: "Science project", startDate: "2026-12-04", tasks: [{ name: "Research", days: 3 }, { name: "Build", days: 5 }, { name: "Present", days: 1 }] }, (r) => r.includes("Research: 2026-12-04 → 2026-12-06") && r.includes("Total: 9 day(s)")],
  // Business (7)
  ["invoice-generator", { client: "ABC Ltd", items: [{ desc: "Website design", qty: 1, price: 500 }, { desc: "Hosting", qty: 12, price: 10 }], taxPercent: 10 }, (r) => r.includes("Subtotal: 620.00") && r.includes("TOTAL: 682.00")],
  ["quotation-generator", { client: "ABC Ltd", items: [{ desc: "Logo design", qty: 1, price: 200 }], taxPercent: 5 }, (r) => r.includes("QUOTATION") && r.includes("TOTAL: 210.00")],
  ["tax-calculator", { amount: 1000, rate: 15 }, (r) => r.includes("Tax: 150.00") && r.includes("Amount + tax: 1150.00")],
  ["percentage-discount-calculator", { price: 200, discountPercent: 25 }, (r) => r.includes("Final price: 150.00") && r.includes("you save 50.00")],
  ["profit-margin-calculator", { cost: 60, price: 100 }, (r) => r.includes("Profit margin: 40.00%") && r.includes("Markup: 66.67%")],
  ["loan-emi-calculator", { principal: 100000, annualRate: 9, months: 24 }, (r) => r.includes("Monthly EMI: 4568.47") && r.includes("Total interest: 9643.38")],
  ["salary-calculator", { basic: 50000, allowances: 10000, deductions: 2000, tax: 3000 }, (r) => r.includes("Gross salary: 60000.00") && r.includes("NET SALARY: 55000.00")],
];

let passed = 0;
let failed = 0;
const failures = [];
for (const [slug, inputs, check] of cases) {
  const out = runTool(slug, inputs);
  let ok = out.success;
  let reason = out.success ? "" : out.result;
  if (ok) {
    try {
      if (!check(out.result)) { ok = false; reason = `unexpected result: ${out.result.slice(0, 200)}`; }
    } catch (e) {
      ok = false; reason = `check threw: ${e.message}`;
    }
  }
  if (ok) { passed++; console.log(`PASS ${slug}`); }
  else { failed++; failures.push(slug); console.log(`FAIL ${slug}: ${reason}`); }
}

// Registry completeness: every registered tool must have a handler and a test case.
const tested = new Set(cases.map(([s]) => s));
const untested = TOOLS.filter((t) => !tested.has(t.slug)).map((t) => t.slug);
if (untested.length > 0) { console.log(`FAIL registry: untested tools: ${untested.join(", ")}`); failed += untested.length; }
if (TOOLS.length !== 51) { console.log(`FAIL registry: expected 51 tools, found ${TOOLS.length}`); failed++; }

console.log(`\n${passed}/${cases.length} tool cases passed, ${failed} failed. Registry: ${TOOLS.length} tools.`);
if (failed > 0) process.exit(1);
