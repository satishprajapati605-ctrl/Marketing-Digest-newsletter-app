import {
  ensureSchema,
  upsertArticles,
  getUnemailedSince,
  markEmailed,
  type Article,
} from "./db";
import { fetchAllFeeds, type FeedError } from "./rss";
import { sendDigest } from "./email";

const PER_SOURCE_CAP = 5;
const TOTAL_CAP = 30;

export type DigestResult = {
  fetched: number;
  inserted: number;
  candidates: number;
  selected: number;
  emailed: boolean;
  windowHours: number;
  errors: FeedError[];
};

/**
 * Full daily run: ingest all feeds, pick the newest un-emailed articles
 * within the time window (capped per source and overall), email them.
 */
export async function runDigest(): Promise<DigestResult> {
  await ensureSchema();

  const { items, errors } = await fetchAllFeeds();
  const inserted = await upsertArticles(items);

  // Widen the window on Mondays so weekend posts aren't missed.
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(new Date());
  const windowHours = weekday === "Mon" ? 72 : 24;
  const cutoff = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  const candidates = await getUnemailedSince(cutoff);

  // Cap per source (candidates are newest-first), then overall.
  const perSource = new Map<string, number>();
  const selected: Article[] = [];
  for (const a of candidates) {
    const count = perSource.get(a.source_id) ?? 0;
    if (count >= PER_SOURCE_CAP) continue;
    perSource.set(a.source_id, count + 1);
    selected.push(a);
    if (selected.length >= TOTAL_CAP) break;
  }

  let emailed = false;
  if (selected.length > 0) {
    await sendDigest(selected);
    await markEmailed(selected.map((a) => a.id));
    emailed = true;
  }

  return {
    fetched: items.length,
    inserted,
    candidates: candidates.length,
    selected: selected.length,
    emailed,
    windowHours,
    errors,
  };
}
