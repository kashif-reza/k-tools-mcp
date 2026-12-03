// Business-tools handlers (7).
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
const money = (n: number) => n.toFixed(2);

function sumAmount(v: unknown, name: string): { total: number; lines: string[] } {
  if (v === undefined || v === null || v === "") return { total: 0, lines: [] };
  if (typeof v === "number" || typeof v === "string") return { total: num(v, name), lines: [] };
  if (Array.isArray(v)) {
    let total = 0;
    const lines: string[] = [];
    for (const item of v as Record<string, unknown>[]) {
      const amt = num(item.amount ?? item.value ?? 0, name);
      total += amt;
      lines.push(`  ${String(item.label ?? item.name ?? "Item")}: ${money(amt)}`);
    }
    return { total, lines };
  }
  throw new Error(`"${name}" must be a number or a list of {label, amount}.`);
}

function buildDocument(kind: "invoice" | "quotation", i: Inputs): HandlerResult {
  const client = str(i.client, "client");
  const itemsRaw = i.items;
  if (!Array.isArray(itemsRaw) || itemsRaw.length === 0) throw new Error('"items" must be a non-empty list like [{"desc": "Design", "qty": 1, "price": 500}].');
  const taxPercent = i.taxPercent !== undefined ? num(i.taxPercent, "taxPercent") : 0;
  const docNumber = i.invoiceNumber ?? i.quoteNumber ?? i.number ?? `${kind === "invoice" ? "INV" : "QT"}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-001`;
  const date = i.date ? String(i.date) : new Date().toISOString().slice(0, 10);
  const title = kind === "invoice" ? "INVOICE" : "QUOTATION";
  let subtotal = 0;
  const itemLines: string[] = [];
  for (const item of itemsRaw as Record<string, unknown>[]) {
    const desc = String(item.desc ?? item.description ?? item.name ?? "Item");
    const qty = num(item.qty ?? item.quantity ?? 1, "qty");
    const price = num(item.price, "price");
    const lineTotal = qty * price;
    subtotal += lineTotal;
    itemLines.push(`  ${desc} — ${qty} × ${money(price)} = ${money(lineTotal)}`);
  }
  const tax = (subtotal * taxPercent) / 100;
  const total = subtotal + tax;
  const lines = [
    `${title} ${docNumber}`,
    `Date: ${date}`,
    `Client: ${client}`,
    ``,
    `Items:`,
    ...itemLines,
    ``,
    `Subtotal: ${money(subtotal)}`,
    `Tax (${taxPercent}%): ${money(tax)}`,
    `TOTAL: ${money(total)}`,
  ];
  if (i.notes) lines.push(``, `Notes: ${String(i.notes)}`);
  if (kind === "quotation") lines.push(``, `This quotation is valid for 30 days.`);
  return {
    result: lines.join("\n"),
    data: { kind, number: String(docNumber), client, subtotal: Number(money(subtotal)), tax: Number(money(tax)), total: Number(money(total)) },
  };
}

export function invoiceGenerator(i: Inputs): HandlerResult {
  return buildDocument("invoice", i);
}
export function quotationGenerator(i: Inputs): HandlerResult {
  return buildDocument("quotation", i);
}

export function taxCalculator(i: Inputs): HandlerResult {
  const amount = num(i.amount, "amount");
  const rate = num(i.rate, "rate");
  const tax = (amount * rate) / 100;
  const net = amount - tax;
  const gross = amount + tax;
  return {
    result: `Amount: ${money(amount)}\nTax rate: ${rate}%\nTax: ${money(tax)}\nAmount + tax: ${money(gross)}\nAmount after tax deducted: ${money(net)}`,
    data: { amount, rate, tax: Number(money(tax)), gross: Number(money(gross)), net: Number(money(net)) },
  };
}

export function percentageDiscountCalculator(i: Inputs): HandlerResult {
  const price = num(i.price, "price");
  const discount = num(i.discountPercent ?? i.discount ?? i.percent, "discountPercent");
  if (discount < 0 || discount > 100) throw new Error('"discountPercent" must be between 0 and 100.');
  const saved = (price * discount) / 100;
  const finalPrice = price - saved;
  return {
    result: `Original price: ${money(price)}\nDiscount: ${discount}% (you save ${money(saved)})\nFinal price: ${money(finalPrice)}`,
    data: { price, discountPercent: discount, saved: Number(money(saved)), finalPrice: Number(money(finalPrice)) },
  };
}

export function profitMarginCalculator(i: Inputs): HandlerResult {
  const cost = num(i.cost, "cost");
  const price = num(i.price, "price");
  if (cost <= 0) throw new Error('"cost" must be above 0.');
  if (price <= 0) throw new Error('"price" must be above 0.');
  const profit = price - cost;
  const margin = (profit / price) * 100;
  const markup = (profit / cost) * 100;
  return {
    result: `Cost: ${money(cost)}\nSelling price: ${money(price)}\nProfit: ${money(profit)}\nProfit margin: ${margin.toFixed(2)}% of selling price\nMarkup: ${markup.toFixed(2)}% on cost`,
    data: { cost, price, profit: Number(money(profit)), marginPercent: Number(margin.toFixed(2)), markupPercent: Number(markup.toFixed(2)) },
  };
}

export function loanEmiCalculator(i: Inputs): HandlerResult {
  const principal = num(i.principal, "principal");
  const annualRate = num(i.annualRate ?? i.rate, "annualRate");
  const months = Math.floor(num(i.months, "months"));
  if (principal <= 0) throw new Error('"principal" must be above 0.');
  if (months < 1) throw new Error('"months" must be at least 1.');
  if (annualRate < 0) throw new Error('"annualRate" cannot be negative.');
  const r = annualRate / 12 / 100;
  let emi: number;
  if (r === 0) emi = principal / months;
  else emi = (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - principal;
  return {
    result: `Loan: ${money(principal)} at ${annualRate}% per year for ${months} month(s)\nMonthly EMI: ${money(emi)}\nTotal interest: ${money(totalInterest)}\nTotal payment: ${money(totalPayment)}`,
    data: { principal, annualRate, months, emi: Number(money(emi)), totalInterest: Number(money(totalInterest)), totalPayment: Number(money(totalPayment)) },
  };
}

export function salaryCalculator(i: Inputs): HandlerResult {
  const basic = num(i.basic, "basic");
  const allowances = sumAmount(i.allowances, "allowances");
  const deductions = sumAmount(i.deductions, "deductions");
  const tax = i.tax !== undefined ? num(i.tax, "tax") : 0;
  const gross = basic + allowances.total;
  const net = gross - deductions.total - tax;
  const lines = [
    `Basic pay: ${money(basic)}`,
    ...(allowances.lines.length ? ["Allowances:", ...allowances.lines] : [`Allowances: ${money(allowances.total)}`]),
    `Gross salary: ${money(gross)}`,
    ...(deductions.lines.length ? ["Deductions:", ...deductions.lines] : [`Deductions: ${money(deductions.total)}`]),
    `Tax: ${money(tax)}`,
    `NET SALARY: ${money(net)}`,
  ];
  return {
    result: lines.join("\n"),
    data: { basic, allowances: Number(money(allowances.total)), gross: Number(money(gross)), deductions: Number(money(deductions.total)), tax, net: Number(money(net)) },
  };
}

export const BUSINESS_HANDLERS: Record<string, (inputs: Inputs) => HandlerResult> = {
  "invoice-generator": invoiceGenerator,
  "quotation-generator": quotationGenerator,
  "tax-calculator": taxCalculator,
  "percentage-discount-calculator": percentageDiscountCalculator,
  "profit-margin-calculator": profitMarginCalculator,
  "loan-emi-calculator": loanEmiCalculator,
  "salary-calculator": salaryCalculator,
};
