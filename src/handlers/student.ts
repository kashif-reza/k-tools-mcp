// Student-tools handlers (10).
import type { HandlerResult, Inputs } from "./dev.js";

function num(v: unknown, name: string): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) throw new Error(`"${name}" must be a number.`);
  return n;
}
function str(v: unknown, name: string): string {
  if (typeof v !== "string" || v === "") throw new Error(`"${name}" is required and must be a non-empty string.`);
  return v;
}
function parseDate(v: unknown, name: string): Date {
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) throw new Error(`"${name}" must be a date like YYYY-MM-DD, got "${v}".`);
  return d;
}
function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

const GRADE_POINTS: Record<string, number> = { "A+": 4.0, A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "B-": 2.7, "C+": 2.3, C: 2.0, "C-": 1.7, "D+": 1.3, D: 1.0, F: 0 };

function gradePointOf(course: Record<string, unknown>): number {
  if (course.grade_point !== undefined) return num(course.grade_point, "grade_point");
  if (course.grade !== undefined) {
    const g = String(course.grade).toUpperCase().trim();
    if (GRADE_POINTS[g] === undefined) throw new Error(`Unknown grade "${course.grade}". Use A, B, C, D, F (with + or -) or a grade_point number.`);
    return GRADE_POINTS[g];
  }
  throw new Error('Each course needs "grade_point" (a number) or "grade" (a letter like A).');
}

function weightedGpa(coursesRaw: unknown, label: string): HandlerResult {
  if (!Array.isArray(coursesRaw) || coursesRaw.length === 0) throw new Error('"courses" must be a non-empty list like [{"credits": 3, "grade": "A"}].');
  let totalCredits = 0;
  let totalPoints = 0;
  const lines: string[] = [];
  for (const c of coursesRaw as Record<string, unknown>[]) {
    const credits = num(c.credits, "credits");
    if (credits <= 0) throw new Error("Course credits must be above 0.");
    const gp = gradePointOf(c);
    if (gp < 0 || gp > 4) throw new Error("grade_point must be between 0 and 4.");
    totalCredits += credits;
    totalPoints += credits * gp;
    lines.push(`  ${c.name ? `${c.name}: ` : ""}${credits} credits × ${gp} = ${(credits * gp).toFixed(2)}`);
  }
  const gpa = totalPoints / totalCredits;
  const result = `${label}: ${gpa.toFixed(2)} / 4.00\n\nCalculation: ${totalPoints.toFixed(2)} total grade points ÷ ${totalCredits} total credits\n\n${lines.join("\n")}`;
  return { result, data: { gpa: Number(gpa.toFixed(2)), totalCredits, totalPoints: Number(totalPoints.toFixed(2)) } };
}

export function cgpaCalculator(i: Inputs): HandlerResult {
  return weightedGpa(i.courses, "CGPA");
}
export function gpaCalculator(i: Inputs): HandlerResult {
  return weightedGpa(i.courses, "GPA");
}

export function gradeCalculator(i: Inputs): HandlerResult {
  const score = num(i.score, "score");
  const total = i.total !== undefined ? num(i.total, "total") : 100;
  if (total <= 0) throw new Error('"total" must be above 0.');
  const pct = (score / total) * 100;
  let letter: string;
  if (pct >= 90) letter = "A";
  else if (pct >= 80) letter = "B";
  else if (pct >= 70) letter = "C";
  else if (pct >= 60) letter = "D";
  else letter = "F";
  return { result: `Score: ${score} / ${total}\nPercentage: ${pct.toFixed(1)}%\nGrade: ${letter}`, data: { score, total, percent: Number(pct.toFixed(1)), grade: letter } };
}

export function examCountdown(i: Inputs): HandlerResult {
  const examDate = parseDate(i.examDate, "examDate");
  const name = i.examName ? String(i.examName) : "Exam";
  const now = i.now ? parseDate(i.now, "now") : new Date();
  const diffMs = examDate.getTime() - now.getTime();
  if (diffMs < 0) {
    const days = Math.floor(Math.abs(diffMs) / 86400000);
    return { result: `${name} was ${days} day(s) ago (${fmtDate(examDate)}). The exam date has already passed.`, data: { daysAgo: days, past: true } };
  }
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return { result: `${name} — ${fmtDate(examDate)}\n${days} day(s), ${hours} hour(s), ${mins} minute(s) remaining.`, data: { days, hours, minutes: mins, past: false } };
}

export function pomodoroTimer(i: Inputs): HandlerResult {
  const focus = Math.floor(num(i.focusMinutes ?? 25, "focusMinutes"));
  const shortBreak = Math.floor(num(i.shortBreak ?? 5, "shortBreak"));
  const longBreak = Math.floor(num(i.longBreak ?? 15, "longBreak"));
  const cycles = Math.min(8, Math.max(1, Math.floor(num(i.cycles ?? 4, "cycles"))));
  if (focus < 1 || shortBreak < 0 || longBreak < 0) throw new Error("Focus must be at least 1 minute; breaks cannot be negative.");
  const lines: string[] = [];
  let total = 0;
  for (let c = 1; c <= cycles; c++) {
    lines.push(`Focus ${c}: ${focus} min`);
    total += focus;
    if (c < cycles) { lines.push(`Short break: ${shortBreak} min`); total += shortBreak; }
    else { lines.push(`Long break: ${longBreak} min`); total += longBreak; }
  }
  const result = `Pomodoro session — ${cycles} focus block(s) of ${focus} min\n\n${lines.join("\n")}\n\nTotal session time: ${total} minutes (${(total / 60).toFixed(1)} hours).\nTip: after each focus block, take the break away from your desk.`;
  return { result, data: { focus, shortBreak, longBreak, cycles, totalMinutes: total } };
}

// ---- Safe expression evaluator: tokenizer + shunting-yard + RPN eval. No eval(). ----
type Tok = { kind: "num" | "op" | "fn" | "lparen" | "rparen" | "const"; value: string };

function tokenize(expr: string): Tok[] {
  const tokens: Tok[] = [];
  let s = expr.trim();
  let pos = 0;
  const isDigit = (c: string) => /[0-9.]/.test(c);
  const isLetter = (c: string) => /[a-zA-Z]/.test(c);
  while (pos < s.length) {
    const c = s[pos];
    if (c === " " || c === "\t") { pos++; continue; }
    if (isDigit(c)) {
      let j = pos;
      while (j < s.length && isDigit(s[j])) j++;
      const n = s.slice(pos, j);
      if (!/^\d+(\.\d+)?$/.test(n)) throw new Error(`Bad number "${n}".`);
      tokens.push({ kind: "num", value: n });
      pos = j;
      continue;
    }
    if (isLetter(c)) {
      let j = pos;
      while (j < s.length && isLetter(s[j])) j++;
      const word = s.slice(pos, j).toLowerCase();
      pos = j;
      if (word === "pi" || word === "e") tokens.push({ kind: "const", value: word });
      else if (["sqrt", "sin", "cos", "tan", "log", "ln", "abs"].includes(word)) tokens.push({ kind: "fn", value: word });
      else throw new Error(`Unknown name "${word}". Allowed: sqrt sin cos tan log ln abs pi e.`);
      continue;
    }
    if ("+-*/^%".includes(c)) { tokens.push({ kind: "op", value: c }); pos++; continue; }
    if (c === "(") { tokens.push({ kind: "lparen", value: c }); pos++; continue; }
    if (c === ")") { tokens.push({ kind: "rparen", value: c }); pos++; continue; }
    throw new Error(`Character "${c}" is not allowed. Use numbers, + - * / ^ % ( ) and sqrt sin cos tan log ln abs pi e.`);
  }
  return tokens;
}

const PRECEDENCE: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };

function toRpn(tokens: Tok[]): Tok[] {
  const out: Tok[] = [];
  const stack: Tok[] = [];
  let prev: Tok | null = null;
  for (const tok of tokens) {
    // Unary minus: insert a 0 before a leading or post-operator minus.
    if (tok.kind === "op" && tok.value === "-" && (prev === null || prev.kind === "op" || prev.kind === "lparen")) {
      out.push({ kind: "num", value: "0" });
    }
    if (tok.kind === "num" || tok.kind === "const") out.push(tok);
    else if (tok.kind === "fn") stack.push(tok);
    else if (tok.kind === "op") {
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.kind === "op" && (PRECEDENCE[top.value] > PRECEDENCE[tok.value] || (PRECEDENCE[top.value] === PRECEDENCE[tok.value] && tok.value !== "^"))) {
          out.push(stack.pop()!);
        } else break;
      }
      stack.push(tok);
    } else if (tok.kind === "lparen") stack.push(tok);
    else if (tok.kind === "rparen") {
      let found = false;
      while (stack.length > 0) {
        const top = stack.pop()!;
        if (top.kind === "lparen") { found = true; break; }
        out.push(top);
      }
      if (!found) throw new Error("Mismatched parentheses.");
      if (stack.length > 0 && stack[stack.length - 1].kind === "fn") out.push(stack.pop()!);
    }
    prev = tok;
  }
  while (stack.length > 0) {
    const top = stack.pop()!;
    if (top.kind === "lparen") throw new Error("Mismatched parentheses.");
    out.push(top);
  }
  return out;
}

function evalRpn(rpn: Tok[]): number {
  const stack: number[] = [];
  for (const tok of rpn) {
    if (tok.kind === "num") stack.push(Number(tok.value));
    else if (tok.kind === "const") stack.push(tok.value === "pi" ? Math.PI : Math.E);
    else if (tok.kind === "fn") {
      const a = stack.pop();
      if (a === undefined) throw new Error(`Function ${tok.value} is missing its argument.`);
      switch (tok.value) {
        case "sqrt": if (a < 0) throw new Error("sqrt of a negative number is not a real number."); stack.push(Math.sqrt(a)); break;
        case "sin": stack.push(Math.sin(a)); break;
        case "cos": stack.push(Math.cos(a)); break;
        case "tan": stack.push(Math.tan(a)); break;
        case "log": if (a <= 0) throw new Error("log needs a positive number."); stack.push(Math.log10(a)); break;
        case "ln": if (a <= 0) throw new Error("ln needs a positive number."); stack.push(Math.log(a)); break;
        case "abs": stack.push(Math.abs(a)); break;
      }
    } else if (tok.kind === "op") {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) throw new Error("The expression is incomplete — an operator is missing a number.");
      switch (tok.value) {
        case "+": stack.push(a + b); break;
        case "-": stack.push(a - b); break;
        case "*": stack.push(a * b); break;
        case "/": if (b === 0) throw new Error("Division by zero."); stack.push(a / b); break;
        case "%": if (b === 0) throw new Error("Modulo by zero."); stack.push(a % b); break;
        case "^": stack.push(Math.pow(a, b)); break;
      }
    }
  }
  if (stack.length !== 1) throw new Error("The expression could not be evaluated — check the parentheses and operators.");
  return stack[0];
}

export function scientificCalculator(i: Inputs): HandlerResult {
  const expr = str(i.expression, "expression");
  if (expr.length > 200) throw new Error("Expression is too long (max 200 characters).");
  const value = evalRpn(toRpn(tokenize(expr)));
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  const rounded = Math.round(value * 1e10) / 1e10;
  return { result: `${expr} = ${rounded}`, data: { expression: expr, value: rounded } };
}

export function equationSolver(i: Inputs): HandlerResult {
  const a = num(i.a, "a");
  const b = num(i.b, "b");
  if (a === 0) throw new Error('"a" cannot be 0 for a linear or quadratic equation.');
  if (i.c === undefined || i.c === null || i.c === "") {
    const x = -b / a;
    return { result: `Linear equation: ${a}x + ${b} = 0\nx = ${x}`, data: { type: "linear", x } };
  }
  const c = num(i.c, "c");
  const disc = b * b - 4 * a * c;
  if (disc < 0) {
    return { result: `Quadratic: ${a}x² + ${b}x + ${c} = 0\nDiscriminant = ${disc} (negative), so there are no real roots — only complex roots.`, data: { type: "quadratic", discriminant: disc, realRoots: [] } };
  }
  if (disc === 0) {
    const x = -b / (2 * a);
    return { result: `Quadratic: ${a}x² + ${b}x + ${c} = 0\nDiscriminant = 0, one repeated root: x = ${x}`, data: { type: "quadratic", discriminant: disc, realRoots: [x] } };
  }
  const r1 = (-b + Math.sqrt(disc)) / (2 * a);
  const r2 = (-b - Math.sqrt(disc)) / (2 * a);
  return { result: `Quadratic: ${a}x² + ${b}x + ${c} = 0\nDiscriminant = ${disc}\nRoots: x = ${r1} and x = ${r2}`, data: { type: "quadratic", discriminant: disc, realRoots: [r1, r2] } };
}

export function examsprintStudyPlanner(i: Inputs): HandlerResult {
  const rawSubjects = i.subjects;
  if (!Array.isArray(rawSubjects) || rawSubjects.length === 0) throw new Error('"subjects" must be a non-empty list of subject names.');
  const subjects = rawSubjects.map((s) => {
    if (typeof s === "string") return { name: s, priority: 1 };
    const o = s as Record<string, unknown>;
    return { name: String(o.name ?? ""), priority: Number(o.priority ?? 1) || 1 };
  });
  if (subjects.some((s) => !s.name)) throw new Error("Every subject needs a name.");
  const examDate = parseDate(i.examDate, "examDate");
  const hoursPerDay = num(i.hoursPerDay ?? 3, "hoursPerDay");
  if (hoursPerDay <= 0 || hoursPerDay > 16) throw new Error('"hoursPerDay" must be between 1 and 16.');
  const start = i.startDate ? parseDate(i.startDate, "startDate") : new Date();
  start.setHours(0, 0, 0, 0);
  const daysLeft = Math.floor((examDate.getTime() - start.getTime()) / 86400000);
  if (daysLeft < 1) throw new Error("The exam date must be in the future.");
  const totalPriority = subjects.reduce((sum, s) => sum + s.priority, 0);
  const lines: string[] = [];
  // Round-robin by priority weight: each day goes to the subject with the
  // lowest (sessions given / priority) ratio so higher-priority subjects get more days.
  const given: Record<string, number> = {};
  for (let d = 0; d < daysLeft; d++) {
    const date = addDays(start, d);
    let best = subjects[0];
    let bestScore = Infinity;
    for (const s of subjects) {
      const score = (given[s.name] ?? 0) / s.priority;
      if (score < bestScore) { bestScore = score; best = s; }
    }
    given[best.name] = (given[best.name] ?? 0) + 1;
    lines.push(`${fmtDate(date)}: ${best.name} — ${hoursPerDay} hour(s)`);
  }
  void totalPriority;
  const summary = subjects.map((s) => `${s.name}: ${given[s.name] ?? 0} day(s)`).join(", ");
  const result = `Study plan — ${daysLeft} day(s) until the exam on ${fmtDate(examDate)}, ${hoursPerDay} hour(s) per day\n\n${lines.join("\n")}\n\nSummary: ${summary}`;
  return { result, data: { days: daysLeft, hoursPerDay, examDate: fmtDate(examDate) } };
}

export function habitTracker(i: Inputs): HandlerResult {
  const habitsRaw = i.habits;
  if (!Array.isArray(habitsRaw) || habitsRaw.length === 0) throw new Error('"habits" must be a non-empty list of habit names.');
  const habits = habitsRaw.map((h) => String(h));
  const days = i.days !== undefined ? Math.floor(num(i.days, "days")) : 7;
  if (![7, 30].includes(days) && (days < 1 || days > 31)) throw new Error('"days" should be 7 or 30 (any value 1-31 is accepted).');
  const start = i.startDate ? parseDate(i.startDate, "startDate") : new Date();
  const header = `| Date | ${habits.join(" | ")} |`;
  const divider = `| --- | ${habits.map(() => "---").join(" | ")} |`;
  const rows: string[] = [];
  for (let d = 0; d < days; d++) rows.push(`| ${fmtDate(addDays(start, d))} | ${habits.map(() => "[ ]").join(" | ")} |`);
  const result = `Habit tracker — ${days} day(s) from ${fmtDate(start)}\nTick [ ] off as [x] each day you complete a habit.\n\n${header}\n${divider}\n${rows.join("\n")}`;
  return { result, data: { days, startDate: fmtDate(start), habits } };
}

export function projectTimelineGenerator(i: Inputs): HandlerResult {
  const project = str(i.project, "project");
  const start = parseDate(i.startDate, "startDate");
  const tasksRaw = i.tasks;
  if (!Array.isArray(tasksRaw) || tasksRaw.length === 0) throw new Error('"tasks" must be a non-empty list like [{"name": "Research", "days": 3}].');
  const lines: string[] = [];
  let cursor = new Date(start);
  let totalDays = 0;
  for (const t of tasksRaw as Record<string, unknown>[]) {
    const name = String(t.name ?? "");
    const days = Math.floor(num(t.days, "days"));
    if (!name) throw new Error("Every task needs a name.");
    if (days < 1) throw new Error(`Task "${name}" needs at least 1 day.`);
    const taskStart = new Date(cursor);
    const taskEnd = addDays(cursor, days - 1);
    lines.push(`${name}: ${fmtDate(taskStart)} → ${fmtDate(taskEnd)} (${days} day(s))`);
    totalDays += days;
    cursor = addDays(taskEnd, 1);
  }
  const end = addDays(cursor, -1);
  const result = `Project timeline — ${project}\nStart: ${fmtDate(start)} | End: ${fmtDate(end)} | Total: ${totalDays} day(s)\n\n${lines.join("\n")}`;
  return { result, data: { project, startDate: fmtDate(start), endDate: fmtDate(end), totalDays } };
}

export const STUDENT_HANDLERS: Record<string, (inputs: Inputs) => HandlerResult> = {
  "examsprint-study-planner": examsprintStudyPlanner,
  "cgpa-calculator": cgpaCalculator,
  "gpa-calculator": gpaCalculator,
  "grade-calculator": gradeCalculator,
  "exam-countdown": examCountdown,
  "pomodoro-timer": pomodoroTimer,
  "scientific-calculator": scientificCalculator,
  "equation-solver": equationSolver,
  "habit-tracker": habitTracker,
  "project-timeline-generator": projectTimelineGenerator,
};
