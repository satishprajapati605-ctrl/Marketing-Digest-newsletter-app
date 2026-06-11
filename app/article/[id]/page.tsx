import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ensureSchema,
  getArticle,
  getRelatedArticles,
  saveSummary,
  type Article,
} from "@/lib/db";
import { generateSummary, type Summary } from "@/lib/summarize";
import { CATEGORY_LABELS, type Category } from "@/lib/sources";
import { SourceFavicon } from "@/components/SourceFavicon";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  ListChecks,
  Lightbulb,
  Check,
  Clock,
  Sparkles,
} from "@/components/Icons";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(d));
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Rough read-time for the summary content. */
function readTime(summary: Summary): number {
  const text = [summary.tldr, ...summary.keyPoints, ...summary.takeaways].join(" ");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await ensureSchema();

  const article = await getArticle(id);
  if (!article) notFound();

  let summary: Summary | null = null;
  let error: string | null = null;

  // Use cached summary if present; otherwise generate and cache it now.
  if (article.summary) {
    try {
      summary = JSON.parse(article.summary) as Summary;
    } catch {
      summary = null;
    }
  }
  if (!summary) {
    try {
      summary = await generateSummary(article.url);
      await saveSummary(id, JSON.stringify(summary));
    } catch (e) {
      error = (e as Error).message;
    }
  }

  let related: Article[] = [];
  try {
    related = await getRelatedArticles(article.category, id, 4);
  } catch {
    // Non-critical — the page still works without related articles.
  }
  const categoryLabel = CATEGORY_LABELS[article.category as Category] ?? article.category;

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      {/* Hero image with category overlay */}
      {article.image_url && (
        <div className="relative mt-5 overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.image_url}
            alt={article.title}
            className="h-56 w-full object-cover sm:h-72"
          />
          <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
            {categoryLabel}
          </span>
        </div>
      )}

      {!article.image_url && (
        <div className="mt-5">
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            {categoryLabel}
          </span>
        </div>
      )}

      <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-gray-900">
        {article.title}
      </h1>

      {/* Meta row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <SourceFavicon url={article.url} name={article.source_name} size={16} />
          {article.source_name}
        </span>
        <span>{fmtDate(article.published_at)}</span>
        {summary && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {readTime(summary)} min read
          </span>
        )}
        {summary && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            AI summarized
          </span>
        )}
      </div>

      {/* Action buttons */}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-gray-100 py-4">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95"
        >
          Read original
          <ArrowUpRight className="h-4 w-4" />
        </a>
        <CopyLinkButton />
        <span className="ml-auto hidden text-xs text-gray-400 sm:inline">
          on {hostname(article.url)}
        </span>
      </div>

      {error && (
        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Couldn&apos;t generate a summary for this one ({error}). You can still
          read it at the source above.
        </div>
      )}

      {summary && (
        <div className="mt-8 space-y-7">
          {/* TL;DR callout */}
          {summary.tldr && (
            <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-emerald-700">
                <FileText className="h-4 w-4" />
                TL;DR
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-gray-800">
                {summary.tldr}
              </p>
            </section>
          )}

          {/* Key points */}
          {summary.keyPoints.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
                <ListChecks className="h-4 w-4 text-emerald-600" />
                Key Points
              </h2>
              <ul className="mt-3 space-y-2.5">
                {summary.keyPoints.map((p, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="text-[15px] leading-relaxed text-gray-800">{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Takeaways */}
          {summary.takeaways.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                Takeaways for Marketers
              </h2>
              <ul className="mt-3 space-y-2.5">
                {summary.takeaways.map((t, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/60 p-3.5"
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-600">
                      <Lightbulb className="h-3 w-3" />
                    </span>
                    <span className="text-[15px] leading-relaxed text-gray-800">{t}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-xs text-gray-400">
            ✨ This summary was generated by AI from the original article and cached
            for instant access.
          </p>
        </div>
      )}

      {/* Related articles */}
      {related.length > 0 && (
        <section className="mt-12 border-t border-gray-100 pt-8">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            More in {categoryLabel}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {related.map((r: Article) => (
              <Link
                key={r.id}
                href={`/article/${r.id}`}
                className="group flex gap-3 rounded-xl border border-gray-200/70 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                {r.image_url && (
                  <div className="hidden shrink-0 overflow-hidden rounded-lg sm:block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.image_url}
                      alt={r.title}
                      className="h-16 w-20 object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-emerald-700">
                    {r.title}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                    Read summary
                    <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
