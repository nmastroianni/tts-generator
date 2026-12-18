import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// A running estimate of the characters sent to the speech service this month.
// Only a month key and a number are stored, never text, voice names or keys.
// It counts what this install sent; the Azure portal has the exact figure.

export type Usage = { month: string; used: number; limit: number };

const DEFAULT_LIMIT = 500_000;
const MAX_COUNT = 1_000_000_000_000;
const KEEP_MONTHS = 12;

let filePath = path.join(process.cwd(), ".data", "usage.json");

/** For tests: use a different file. */
export function setUsageFileForTests(p: string) {
  filePath = p;
}

export function currentMonth(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

/** AZURE_MONTHLY_CHAR_LIMIT, or the free-tier default if unset or not a positive whole number. */
export function monthlyLimit(raw = process.env.AZURE_MONTHLY_CHAR_LIMIT): number {
  const n = Number(raw?.trim());
  return Number.isSafeInteger(n) && n > 0 ? n : DEFAULT_LIMIT;
}

const validCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= MAX_COUNT;

async function readMonths(): Promise<Record<string, number>> {
  try {
    const data = JSON.parse(await readFile(filePath, "utf8"));
    const months = data?.version === 1 ? data.months : null;
    if (!months || typeof months !== "object" || Array.isArray(months)) return {};
    const clean: Record<string, number> = {};
    for (const [key, value] of Object.entries(months)) {
      if (/^\d{4}-\d{2}$/.test(key) && validCount(value)) clean[key] = value;
    }
    return clean;
  } catch {
    return {};
  }
}

/** Current estimate, or null if it cannot be read as a number. */
export async function getUsage(now = new Date()): Promise<Usage> {
  const month = currentMonth(now);
  const months = await readMonths();
  return { month, used: months[month] ?? 0, limit: monthlyLimit() };
}

// One write at a time, so two quick requests cannot lose each other's count.
let queue: Promise<unknown> = Promise.resolve();

/** Adds characters to this month's count. Never throws: counting must not break speech. */
export function recordUsage(characters: number, now = new Date()): Promise<Usage> {
  const run = async (): Promise<Usage> => {
    const month = currentMonth(now);
    const add = validCount(characters) ? characters : 0;
    const months = await readMonths();
    months[month] = Math.min((months[month] ?? 0) + add, MAX_COUNT);
    const kept = Object.keys(months).sort().slice(-KEEP_MONTHS);
    const next: Record<string, number> = {};
    for (const k of kept) next[k] = months[k];
    try {
      await mkdir(path.dirname(filePath), { recursive: true });
      const tmp = `${filePath}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify({ version: 1, months: next }), "utf8");
      await rename(tmp, filePath);
    } catch (error) {
      console.error(
        "Usage count could not be saved:",
        error instanceof Error ? error.name : "unknown error"
      );
    }
    return { month, used: next[month] ?? 0, limit: monthlyLimit() };
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}
