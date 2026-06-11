import OpenAI from "openai";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { BROWSER_UA } from "./rss";

// Lazily create the client so a missing key surfaces as a catchable error
// at call time (graceful message) rather than crashing the route on import.
let _openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!_openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not set");
    }
    _openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30000, // fail fast instead of hanging the serverless function
      maxRetries: 1,
    });
  }
  return _openai;
}

export type Summary = {
  tldr: string;
  keyPoints: string[];
  takeaways: string[];
};

async function fetchArticleText(url: string): Promise<string> {
  // Abort a slow/hanging origin so it can't eat the whole function budget.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  let html: string;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA },
      redirect: "follow",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Could not fetch article (HTTP ${res.status})`);
    html = await res.text();
  } finally {
    clearTimeout(timer);
  }

  // Cap the HTML before parsing so a huge page can't exhaust memory.
  const dom = new JSDOM(html.slice(0, 800_000), { url });
  const article = new Readability(dom.window.document).parse();
  const text = (article?.textContent ?? "").replace(/\s+/g, " ").trim();

  if (!text || text.length < 200) {
    throw new Error("Could not extract readable article content");
  }
  // Keep the prompt within a sane token budget.
  return text.slice(0, 12000);
}

export async function generateSummary(url: string): Promise<Summary> {
  const content = await fetchArticleText(url);

  const completion = await getOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a senior digital marketing analyst. Summarize the article for a busy PPC/SEO professional. " +
          'Respond ONLY with JSON of exactly this shape: {"tldr": string, "keyPoints": string[], "takeaways": string[]}. ' +
          "tldr: 2-3 sentence overview. keyPoints: 3-6 concise factual bullets. " +
          "takeaways: 2-4 actionable insights a marketer can apply. Do not include any text outside the JSON.",
      },
      {
        role: "user",
        content: `Summarize this article:\n\n${content}`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as Partial<Summary>;

  return {
    tldr: typeof parsed.tldr === "string" ? parsed.tldr : "",
    keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
    takeaways: Array.isArray(parsed.takeaways) ? parsed.takeaways : [],
  };
}
