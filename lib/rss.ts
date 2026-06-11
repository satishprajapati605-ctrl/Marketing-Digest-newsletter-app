import Parser from "rss-parser";
import { createHash } from "crypto";
import { SOURCES, type Source } from "./sources";
import type { NewArticle } from "./db";

// A realistic browser UA reduces 403s from sources behind bot protection.
export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const parser = new Parser({
  timeout: 20000,
  headers: {
    "User-Agent": BROWSER_UA,
    Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
  },
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail"],
      ["content:encoded", "contentEncoded"],
    ],
  },
});

/** Pull the best available image URL out of a feed item, or null. */
function extractImage(item: Record<string, unknown>): string | null {
  // 1. <media:content url="..." medium="image">  (may be an array)
  const media = item.mediaContent;
  const mediaArr = Array.isArray(media) ? media : media ? [media] : [];
  for (const m of mediaArr) {
    const attrs = (m as { $?: { url?: string; medium?: string; type?: string } })?.$;
    const url = attrs?.url;
    if (url && (attrs?.medium === "image" || attrs?.type?.startsWith("image") || !attrs?.medium)) {
      return url;
    }
  }

  // 2. <media:thumbnail url="...">
  const thumbUrl = (item.mediaThumbnail as { $?: { url?: string } })?.$?.url;
  if (thumbUrl) return thumbUrl;

  // 3. <enclosure url="..." type="image/...">
  const enc = item.enclosure as { url?: string; type?: string } | undefined;
  if (enc?.url && (enc.type?.startsWith("image") || /\.(jpe?g|png|webp|gif)/i.test(enc.url))) {
    return enc.url;
  }

  // 4. First <img> inside the article HTML body.
  const html = (item.contentEncoded as string) ?? (item.content as string) ?? "";
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (m) return m[1];

  return null;
}

export function articleId(url: string): string {
  return createHash("sha1").update(url).digest("hex");
}

function cleanText(s: string | undefined | null): string | null {
  if (!s) return null;
  const t = s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, 320) : null;
}

async function fetchSource(source: Source): Promise<NewArticle[]> {
  const feed = await parser.parseURL(source.feedUrl);
  return (feed.items ?? [])
    .filter((i) => i.link && i.title)
    .map((i) => {
      const url = i.link!.split("#")[0].trim();
      const rawDate = i.isoDate ?? i.pubDate;
      const date = rawDate ? new Date(rawDate) : new Date();
      return {
        id: articleId(url),
        source_id: source.id,
        source_name: source.name,
        category: source.category,
        title: i.title!.trim(),
        url,
        excerpt: cleanText(i.contentSnippet ?? i.summary ?? i.content),
        published_at: isNaN(date.getTime()) ? new Date() : date,
        image_url: extractImage(i as unknown as Record<string, unknown>),
      } satisfies NewArticle;
    });
}

export type FeedError = { source: string; error: string };

/** Fetch every source in parallel; collect items and per-source errors. */
export async function fetchAllFeeds(): Promise<{
  items: NewArticle[];
  errors: FeedError[];
}> {
  const settled = await Promise.allSettled(SOURCES.map(fetchSource));
  const items: NewArticle[] = [];
  const errors: FeedError[] = [];

  settled.forEach((result, idx) => {
    if (result.status === "fulfilled") {
      items.push(...result.value);
    } else {
      const reason = result.reason as { message?: string } | undefined;
      errors.push({
        source: SOURCES[idx].name,
        error: reason?.message ?? String(result.reason),
      });
    }
  });

  // Dedupe by id (same URL appearing in overlapping feeds).
  const map = new Map<string, NewArticle>();
  for (const item of items) {
    if (!map.has(item.id)) map.set(item.id, item);
  }

  return { items: [...map.values()], errors };
}
