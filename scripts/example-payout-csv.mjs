#!/usr/bin/env node
/**
 * Writes a payout CSV Dishpute can read.
 *
 * Two header dialects we already map:
 *   --style portal   DoorDash-ish export (Transaction Type, Error Charge, Net Payout)
 *   --style report   The mixed report you used (Gross_Sales, Commission_Fee as negatives)
 *
 * Usage:
 *   node scripts/example-payout-csv.mjs
 *   node scripts/example-payout-csv.mjs --style report --out ~/Desktop/dishpute-example.csv
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const args = process.argv.slice(2);
const style = flag("style") ?? "portal";
const out =
  flag("out") ??
  resolve(process.cwd(), "data", style === "report" ? "example-payout-report.csv" : "example-payout-portal.csv");

function flag(name) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function money(n) {
  return n.toFixed(2);
}

const rows = [
  {
    date: "2026-11-03",
    order: "DD-2001",
    platform: "DoorDash",
    type: "Delivery",
    gross: 40,
    commission: 8,
    take: 0,
    note: "",
  },
  {
    date: "2026-11-03",
    order: "UE-5002",
    platform: "UberEats",
    type: "Delivery",
    gross: 65,
    commission: 19.5,
    take: 0,
    note: "",
  },
  {
    date: "2026-11-04",
    order: "DD-2003",
    platform: "DoorDash",
    type: "Error Charge",
    gross: 110,
    commission: 22,
    take: 25,
    note: "Error charge",
  },
  {
    date: "2026-11-04",
    order: "UE-5004",
    platform: "UberEats",
    type: "Delivery",
    gross: 35.5,
    commission: 10.65,
    take: 0,
    note: "",
  },
  {
    date: "2026-11-05",
    order: "DD-2005",
    platform: "DoorDash",
    type: "Delivery",
    gross: 85,
    commission: 17,
    take: 0,
    note: "",
  },
  {
    date: "2026-11-05",
    order: "GH-3108",
    platform: "Grubhub",
    type: "Delivery",
    gross: 48,
    commission: 14.4,
    take: 0,
    note: "",
  },
  {
    date: "2026-11-06",
    order: "DD-4418",
    platform: "DoorDash",
    type: "Error Charge",
    gross: 36.5,
    commission: 0,
    take: 36.5,
    note: "Order never arrived",
  },
];

function portalCsv() {
  const header = [
    "Transaction ID",
    "Order ID",
    "Timestamp",
    "Transaction Type",
    "Subtotal",
    "Commission",
    "Error Charge",
    "Net Payout",
    "Description",
    "Platform",
  ];
  const body = rows.map((row, i) => {
    const error = -row.take;
    const net = row.gross - row.commission + error;
    return [
      `TX-${1001 + i}`,
      row.order,
      row.date,
      row.type,
      money(row.gross),
      money(row.commission),
      money(error),
      money(net),
      row.note,
      row.platform,
    ].join(",");
  });
  return [header.join(","), ...body].join("\n") + "\n";
}

function reportCsv() {
  const header = [
    "Transaction_Date",
    "Order_ID",
    "Platform",
    "Gross_Sales",
    "Commission_Fee",
    "Adjustments_Deductions",
    "Net_Payout_Amount",
  ];
  const body = rows.map((row) => {
    const commission = -row.commission;
    const take = -row.take;
    const net = row.gross + commission + take;
    return [
      row.date,
      row.order,
      row.platform,
      money(row.gross),
      money(commission),
      money(take),
      money(net),
    ].join(",");
  });
  return [header.join(","), ...body].join("\n") + "\n";
}

if (style !== "portal" && style !== "report") {
  console.error('Use --style portal or --style report');
  process.exit(1);
}

const csv = style === "report" ? reportCsv() : portalCsv();
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, csv, "utf8");
process.stdout.write(csv);
console.error(`\nWrote ${out}`);
console.error(
  "Expected flag: DD-2003 short $25, DD-4418 unpaid/never-arrived $36.50. The rest should match.",
);
