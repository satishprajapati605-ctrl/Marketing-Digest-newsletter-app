import postgres from "postgres";

// Reuse a single connection across hot-reloads in dev.
const globalForDb = globalThis as unknown as {
  sql?: ReturnType<typeof postgres>;
};

export const sql =
  globalForDb.sql ??
  postgres(process.env.DATABASE_URL!, {
    ssl: "require",
    max: 5,
    idle_timeout: 20,
  });

if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export type Article = {
  id: string;
  source_id: string;
  source_name: string;
  category: string;
  title: string;
  url: string;
  excerpt: string | null;
  published_at: Date;
  created_at: Date;
  emailed_at: Date | null;
  summary: string | null;
  summarized_at: Date | null;
  image_url: string | null;
};

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS articles (
          id            TEXT PRIMARY KEY,
          source_id     TEXT NOT NULL,
          source_name   TEXT NOT NULL,
          category      TEXT NOT NULL,
          title         TEXT NOT NULL,
          url           TEXT NOT NULL UNIQUE,
          excerpt       TEXT,
          published_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
          created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
          emailed_at    TIMESTAMPTZ,
          summary       TEXT,
          summarized_at TIMESTAMPTZ,
          image_url     TEXT
        )
      `;
      // Migrate existing tables that predate the image_url column.
      await sql`ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_url TEXT`;
      await sql`CREATE INDEX IF NOT EXISTS idx_articles_published ON articles (published_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_articles_emailed ON articles (emailed_at)`;
    })().catch((e) => {
      // Reset so a transient failure can be retried on the next call.
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

export type NewArticle = {
  id: string;
  source_id: string;
  source_name: string;
  category: string;
  title: string;
  url: string;
  excerpt: string | null;
  published_at: Date;
  image_url: string | null;
};

/** Insert new articles, ignoring any we already have. Returns count inserted. */
export async function upsertArticles(items: NewArticle[]): Promise<number> {
  if (items.length === 0) return 0;
  const rows = items.map((i) => ({
    id: i.id,
    source_id: i.source_id,
    source_name: i.source_name,
    category: i.category,
    title: i.title,
    url: i.url,
    excerpt: i.excerpt,
    published_at: i.published_at,
    image_url: i.image_url,
  }));
  const inserted = await sql`
    INSERT INTO articles ${sql(
      rows,
      "id",
      "source_id",
      "source_name",
      "category",
      "title",
      "url",
      "excerpt",
      "published_at",
      "image_url",
    )}
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `;
  return inserted.length;
}

/** Articles published since `cutoff` that haven't been emailed yet, newest first. */
export async function getUnemailedSince(cutoff: Date): Promise<Article[]> {
  return (await sql<Article[]>`
    SELECT * FROM articles
    WHERE emailed_at IS NULL AND published_at >= ${cutoff}
    ORDER BY published_at DESC
  `) as unknown as Article[];
}

export async function markEmailed(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await sql`UPDATE articles SET emailed_at = now() WHERE id IN ${sql(ids)}`;
}

export async function getArticle(id: string): Promise<Article | null> {
  const rows = (await sql<Article[]>`
    SELECT * FROM articles WHERE id = ${id} LIMIT 1
  `) as unknown as Article[];
  return rows[0] ?? null;
}

export async function saveSummary(id: string, summary: string): Promise<void> {
  await sql`
    UPDATE articles
    SET summary = ${summary}, summarized_at = now()
    WHERE id = ${id}
  `;
}

export async function getRecentArticles(limit = 60): Promise<Article[]> {
  return (await sql<Article[]>`
    SELECT * FROM articles ORDER BY published_at DESC LIMIT ${limit}
  `) as unknown as Article[];
}

export type ArticleFilter = {
  category?: string;
  q?: string;
};

/** Build a WHERE fragment from the active filters (empty when no filters). */
function whereClause(filter: ArticleFilter) {
  const clauses: ReturnType<typeof sql>[] = [];
  if (filter.category) clauses.push(sql`category = ${filter.category}`);
  if (filter.q) {
    const like = `%${filter.q}%`;
    clauses.push(sql`(title ILIKE ${like} OR excerpt ILIKE ${like})`);
  }
  if (clauses.length === 0) return sql``;
  let combined = clauses[0];
  for (let i = 1; i < clauses.length; i++) combined = sql`${combined} AND ${clauses[i]}`;
  return sql`WHERE ${combined}`;
}

export type ArticlePage = {
  rows: Article[];
  total: number;
};

/** Paginated, filtered article list (newest first). `page` is 1-based. */
export async function getArticlesPage(
  filter: ArticleFilter,
  page: number,
  pageSize: number,
): Promise<ArticlePage> {
  const where = whereClause(filter);
  const offset = (page - 1) * pageSize;

  const rows = (await sql<Article[]>`
    SELECT * FROM articles ${where}
    ORDER BY published_at DESC
    LIMIT ${pageSize} OFFSET ${offset}
  `) as unknown as Article[];

  const countRows = (await sql`
    SELECT COUNT(*)::int AS count FROM articles ${where}
  `) as unknown as { count: number }[];

  return { rows, total: countRows[0]?.count ?? 0 };
}

export type DigestStats = {
  total: number;
  emailed: number;
  summarized: number;
  byCategory: Record<string, number>;
};

/** Aggregate counts for the dashboard knowledge-base cards. */
export async function getStats(): Promise<DigestStats> {
  const totals = (await sql`
    SELECT
      COUNT(*)::int AS total,
      (COUNT(*) FILTER (WHERE emailed_at IS NOT NULL))::int AS emailed,
      (COUNT(*) FILTER (WHERE summary IS NOT NULL))::int AS summarized
    FROM articles
  `) as unknown as { total: number; emailed: number; summarized: number }[];

  const cats = (await sql`
    SELECT category, COUNT(*)::int AS count FROM articles GROUP BY category
  `) as unknown as { category: string; count: number }[];

  const byCategory: Record<string, number> = {};
  for (const c of cats) byCategory[c.category] = c.count;

  const t = totals[0] ?? { total: 0, emailed: 0, summarized: 0 };
  return { ...t, byCategory };
}

/** Other recent articles in the same category, excluding the given id. */
export async function getRelatedArticles(
  category: string,
  excludeId: string,
  limit = 4,
): Promise<Article[]> {
  return (await sql<Article[]>`
    SELECT * FROM articles
    WHERE category = ${category} AND id <> ${excludeId}
    ORDER BY published_at DESC
    LIMIT ${limit}
  `) as unknown as Article[];
}
