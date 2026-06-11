// The list of sources we monitor. Add/remove entries here to change coverage.
// `feedUrl` is the RSS feed; `homepage` is just for reference/links.

export type Category = "News" | "PPC" | "SEO";

export type Source = {
  id: string;
  name: string;
  category: Category;
  feedUrl: string;
  homepage: string;
};

export const SOURCES: Source[] = [
  {
    id: "sej-news",
    name: "Search Engine Journal — News",
    category: "News",
    feedUrl: "https://www.searchenginejournal.com/category/news/feed/",
    homepage: "https://www.searchenginejournal.com/category/news/",
  },
  {
    id: "searchengineland",
    name: "Search Engine Land",
    category: "News",
    feedUrl: "https://searchengineland.com/feed",
    homepage: "https://searchengineland.com/",
  },
  {
    id: "sel-ppc",
    name: "Search Engine Land — PPC",
    category: "PPC",
    feedUrl: "https://searchengineland.com/library/ppc/feed",
    homepage: "https://searchengineland.com/library/ppc",
  },
  {
    id: "ppcnewsfeed",
    name: "PPC News Feed",
    category: "PPC",
    feedUrl: "https://ppcnewsfeed.com/feed/",
    homepage: "https://ppcnewsfeed.com/",
  },
  {
    id: "whitesharkmedia",
    name: "White Shark Media",
    category: "PPC",
    feedUrl: "https://www.whitesharkmedia.com/blog/feed",
    homepage: "https://www.whitesharkmedia.com/",
  },
  {
    id: "sej-seo",
    name: "Search Engine Journal — SEO",
    category: "SEO",
    feedUrl: "https://www.searchenginejournal.com/category/seo/feed/",
    homepage: "https://www.searchenginejournal.com/category/seo/",
  },
  {
    id: "seranking",
    name: "SE Ranking Blog",
    category: "SEO",
    feedUrl: "https://seranking.com/blog/feed/",
    homepage: "https://seranking.com/blog/",
  },
  {
    id: "techwyse-seo",
    name: "TechWyse — SEO",
    category: "SEO",
    feedUrl: "https://www.techwyse.com/blog/category/search-engine-optimization/feed/",
    homepage: "https://www.techwyse.com/blog/category/search-engine-optimization",
  },
];

export const CATEGORY_ORDER: Category[] = ["News", "PPC", "SEO"];

export const CATEGORY_LABELS: Record<Category, string> = {
  News: "📰 News & Updates",
  PPC: "💰 PPC & Paid Media",
  SEO: "🔍 SEO & Content",
};
