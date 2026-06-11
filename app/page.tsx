import Link from "next/link";
import {
  ensureSchema,
  getArticlesPage,
  getStats,
  type Article,
} from "@/lib/db";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  SOURCES,
  type Category,
} from "@/lib/sources";
import { RunNowButton } from "@/components/RunNowButton";
import { SourceFavicon } from "@/components/SourceFavicon";
import {
  TrendingUp,
  Sparkles,
  ArrowUpRight,
  Rss,
  Clock,
  Mail,
  Search,
  Database,
  Layers,
  CheckCircle,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

type SearchParams = {
  category?: string;
  q?: string;
  page?: string;
};

function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Build a dashboard URL preserving the active filters. */
function buildHref(opts: { category?: string; q?: string; page?: number }): string {
  const sp = new URLSearchParams();
  if (opts.category) sp.set("category", opts.category);
  if (opts.q) sp.set("q", opts.q);
  if (opts.page && opts.page > 1) sp.set("page", String(opts.page));
  const s = sp.toString();
  return s ? `/?${s}` : "/";
}

function CategoryPill({ category }: { category: string }) {
  const label = CATEGORY_LABELS[category as Category] ?? category;
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
      {label}
    </span>
  );
}

function MetaLine({ a }: { a: Article }) {
  return (
    <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
      <SourceFavicon url={a.url} name={a.source_name} size={14} />
      <span>
        {a.source_name} · {fmtDate(a.published_at)}
      </span>
      {a.emailed_at && (
        <span className="ml-1 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
          ✅ emailed
        </span>
      )}
    </div>
  );
}

function ArticleLinks({ a }: { a: Article }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Link
        href={`/article/${a.id}`}
        className="group/btn inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md active:scale-95"
      >
        <Sparkles className="h-4 w-4 transition group-hover/btn:rotate-12" />
        Read AI summary
      </Link>
      <a
        href={a.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group/orig inline-flex items-center gap-1 text-sm font-medium text-gray-400 transition hover:text-gray-600"
      >
        Original on {hostname(a.url)}
        <ArrowUpRight className="h-3.5 w-3.5 transition group-hover/orig:translate-x-0.5 group-hover/orig:-translate-y-0.5" />
      </a>
    </div>
  );
}

function HeroCard({ a }: { a: Article }) {
  return (
    <article className="group mb-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200/70 transition hover:shadow-md">
      {a.image_url && (
        <div className="relative h-52 w-full overflow-hidden sm:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.image_url}
            alt={a.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
            ⭐ Featured
          </span>
        </div>
      )}
      <div className="p-6">
        <CategoryPill category={a.category} />
        <Link
          href={`/article/${a.id}`}
          className="mt-3 block text-2xl font-bold leading-tight text-gray-900 transition hover:text-emerald-700"
        >
          {a.title}
        </Link>
        {a.excerpt && (
          <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-gray-600">
            {a.excerpt}
          </p>
        )}
        <MetaLine a={a} />
        <ArticleLinks a={a} />
      </div>
    </article>
  );
}

function ArticleCard({ a, index }: { a: Article; index: number }) {
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="group flex animate-fade-in-up gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200/70 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
    >
      <div className="min-w-0 flex-1">
        <CategoryPill category={a.category} />
        <Link
          href={`/article/${a.id}`}
          className="mt-2.5 block text-lg font-semibold leading-snug text-gray-900 transition hover:text-emerald-700"
        >
          {a.title}
        </Link>
        {a.excerpt && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">
            {a.excerpt}
          </p>
        )}
        <MetaLine a={a} />
        <ArticleLinks a={a} />
      </div>
      {a.image_url && (
        <div className="hidden shrink-0 overflow-hidden rounded-xl sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.image_url}
            alt={a.title}
            className="h-[110px] w-[140px] object-cover transition duration-500 group-hover:scale-105"
          />
        </div>
      )}
    </article>
  );
}

function StatCard({
  icon,
  value,
  label,
  index,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  index: number;
}) {
  return (
    <div
      style={{ animationDelay: `${index * 70}ms` }}
      className="animate-fade-in-up rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm"
    >
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
        {icon}
      </span>
      <div className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900">
        {value.toLocaleString("en-IN")}
      </div>
      <div className="text-xs font-medium text-gray-400">{label}</div>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  category,
  q,
}: {
  page: number;
  totalPages: number;
  category?: string;
  q?: string;
}) {
  if (totalPages <= 1) return null;

  // Windowed page numbers around the current page.
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages: number[] = [];
  for (let p = start; p <= end; p++) pages.push(p);

  const base = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-semibold transition";

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5">
      <Link
        href={buildHref({ category, q, page: Math.max(1, page - 1) })}
        aria-disabled={page === 1}
        className={`${base} ${page === 1 ? "pointer-events-none border border-gray-200 text-gray-300" : "border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-700"}`}
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>

      {pages.map((p) => (
        <Link
          key={p}
          href={buildHref({ category, q, page: p })}
          className={`${base} ${p === page ? "bg-emerald-600 text-white shadow-sm" : "border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-700"}`}
        >
          {p}
        </Link>
      ))}

      <Link
        href={buildHref({ category, q, page: Math.min(totalPages, page + 1) })}
        aria-disabled={page === totalPages}
        className={`${base} ${page === totalPages ? "pointer-events-none border border-gray-200 text-gray-300" : "border border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:text-emerald-700"}`}
      >
        <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const category =
    sp.category && CATEGORY_ORDER.includes(sp.category as Category)
      ? sp.category
      : undefined;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  let stats = { total: 0, emailed: 0, summarized: 0, byCategory: {} as Record<string, number> };
  let rows: Article[] = [];
  let total = 0;
  let dbError: string | null = null;

  try {
    await ensureSchema();
    [stats, { rows, total }] = await Promise.all([
      getStats(),
      getArticlesPage({ category, q }, page, PAGE_SIZE),
    ]);
  } catch (e) {
    dbError = (e as Error).message;
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isFiltered = Boolean(category || q);
  const showHero = page === 1 && !isFiltered && rows.length > 0;
  const hero = showHero ? rows[0] : null;
  const listItems = showHero ? rows.slice(1) : rows;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-5 sm:py-10">
      {/* Gradient header */}
      <header className="animate-fade-in overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 px-7 py-8 text-white shadow-lg shadow-emerald-600/20">
        <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/20 backdrop-blur">
            <TrendingUp className="h-6 w-6" />
          </span>
          Marketing Digest
        </h1>
        <p className="mt-3 max-w-lg text-sm text-emerald-50/90 sm:text-base">
          Your daily PPC &amp; SEO briefing — AI-summarized and delivered to your
          inbox every morning at 10 AM IST.
        </p>
      </header>

      {/* Knowledge-base stats */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard index={0} icon={<Database className="h-5 w-5" />} value={stats.total} label="Articles collected" />
        <StatCard index={1} icon={<FileText className="h-5 w-5" />} value={stats.summarized} label="AI summaries" />
        <StatCard index={2} icon={<CheckCircle className="h-5 w-5" />} value={stats.emailed} label="Emailed to you" />
        <StatCard index={3} icon={<Layers className="h-5 w-5" />} value={SOURCES.length} label="Sources monitored" />
      </section>

      {/* Action bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-gray-900">Run it now</p>
            <p className="text-xs text-gray-400">
              Fetches all feeds and emails any new articles to your inbox.
            </p>
          </div>
        </div>
        <RunNowButton />
      </div>

      {dbError && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Database error: {dbError}
        </div>
      )}

      {/* Sources we monitor */}
      <section className="mt-8">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gray-500">
          <Rss className="h-4 w-4 text-emerald-600" />
          Sources we monitor
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SOURCES.map((s) => (
            <a
              key={s.id}
              href={s.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-gray-200/70 bg-white px-3.5 py-2.5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <SourceFavicon url={s.homepage} name={s.name} size={24} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-700">
                {s.name}
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                {s.category}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Sticky filter bar */}
      <div className="sticky top-0 z-10 -mx-4 mt-8 border-b border-gray-200/70 bg-[#f6f7f9]/85 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category chips */}
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildHref({ q })}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${!category ? "bg-emerald-600 text-white shadow-sm" : "bg-white text-gray-600 ring-1 ring-gray-200 hover:ring-emerald-300"}`}
            >
              All ({stats.total})
            </Link>
            {CATEGORY_ORDER.map((c) => (
              <Link
                key={c}
                href={buildHref({ category: c, q })}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${category === c ? "bg-emerald-600 text-white shadow-sm" : "bg-white text-gray-600 ring-1 ring-gray-200 hover:ring-emerald-300"}`}
              >
                {CATEGORY_LABELS[c]} ({stats.byCategory[c] ?? 0})
              </Link>
            ))}
          </div>

          {/* Search */}
          <form action="/" method="get" className="relative shrink-0">
            {category && <input type="hidden" name="category" value={category} />}
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search articles…"
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:w-64"
            />
          </form>
        </div>
      </div>

      {/* Results header */}
      <div className="mb-4 mt-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            {isFiltered ? "Results" : "Latest collected"}
          </h2>
          <span className="inline-flex items-center rounded-full bg-gray-200/70 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
            {total}
          </span>
        </div>
        {isFiltered && (
          <Link href="/" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
            Clear filters
          </Link>
        )}
      </div>

      {q && (
        <p className="mb-4 text-sm text-gray-500">
          Showing matches for <span className="font-semibold text-gray-700">“{q}”</span>
        </p>
      )}

      {rows.length === 0 && !dbError && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white/50 p-10 text-center">
          <p className="text-gray-500">
            {isFiltered ? (
              <>No articles match your filters. Try a different category or search.</>
            ) : (
              <>
                No articles yet. Hit{" "}
                <span className="font-semibold text-emerald-700">
                  &ldquo;Run digest now&rdquo;
                </span>{" "}
                to fetch the latest.
              </>
            )}
          </p>
        </div>
      )}

      {hero && <HeroCard a={hero} />}

      <div className="space-y-4">
        {listItems.map((a, i) => (
          <ArticleCard key={a.id} a={a} index={i} />
        ))}
      </div>

      <Pagination page={page} totalPages={totalPages} category={category} q={q} />
    </main>
  );
}
