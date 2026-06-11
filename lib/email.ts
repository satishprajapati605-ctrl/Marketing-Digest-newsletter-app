import { Resend } from "resend";
import type { Article } from "./db";
import { CATEGORY_LABELS, type Category } from "./sources";

const resend = new Resend(process.env.RESEND_API_KEY);

const ACCENT = "#059669"; // emerald-600
const ACCENT_DARK = "#047857"; // emerald-700
const CHIP_BG = "#ecfdf5"; // emerald-50

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    ...opts,
  }).format(new Date(d));
}

/** Bare domain of a URL, e.g. "searchengineland.com". */
function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Favicon for the article's domain via Google's favicon service. */
function faviconUrl(url: string): string {
  const h = hostname(url);
  return h ? `https://www.google.com/s/favicons?sz=64&domain=${h}` : "";
}

/** A filled pill badge in the accent colour. */
function categoryPill(category: string): string {
  const label = CATEGORY_LABELS[category as Category] ?? category;
  return `<span style="display:inline-block;background:${CHIP_BG};color:${ACCENT_DARK};font-size:11px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;padding:4px 10px;border-radius:999px;">${escapeHtml(label)}</span>`;
}

/** Source line: favicon + source name + date. */
function metaLine(a: Article): string {
  const date = fmtDate(a.published_at, { day: "numeric", month: "short", year: "numeric" });
  const fav = faviconUrl(a.url);
  const icon = fav
    ? `<img src="${fav}" width="14" height="14" alt="" style="vertical-align:middle;border-radius:3px;border:0;margin-right:6px;" />`
    : "";
  return `<div style="font-size:12px;color:#9ca3af;margin:12px 0 0;">${icon}<span style="vertical-align:middle;">${escapeHtml(a.source_name)} &middot; ${date}</span></div>`;
}

/** Primary CTA button + secondary original-article link. */
function actions(summaryLink: string, original: string, domain: string): string {
  return `<div style="margin-top:16px;">
    <a href="${summaryLink}" style="display:inline-block;background:${ACCENT};color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:9px 16px;border-radius:10px;">✨ Read AI summary</a>
    <a href="${escapeHtml(original)}" style="font-size:13px;color:#9ca3af;text-decoration:none;margin-left:14px;">Original on ${escapeHtml(domain)} &#8599;</a>
  </div>`;
}

/** Featured article — full-width image on top, larger title. */
function renderHero(a: Article, appUrl: string): string {
  const summaryLink = `${appUrl}/article/${a.id}`;
  const domain = hostname(a.url);
  const image = a.image_url
    ? `<img src="${escapeHtml(a.image_url)}" alt="${escapeHtml(a.title)}" width="100%" style="display:block;width:100%;max-width:100%;height:auto;border-radius:14px 14px 0 0;border:0;" />`
    : "";

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:24px 0 20px;border:1px solid #eceef1;border-radius:14px;overflow:hidden;background:#ffffff;">
    ${image ? `<tr><td style="font-size:0;line-height:0;">${image}</td></tr>` : ""}
    <tr><td class="pad" style="padding:22px;">
      ${categoryPill(a.category)}
      <a href="${summaryLink}" class="hero-title" style="display:block;margin-top:12px;font-size:22px;font-weight:800;color:#111111;text-decoration:none;line-height:1.3;">${escapeHtml(a.title)}</a>
      ${a.excerpt ? `<div style="font-size:15px;color:#4b5563;margin:10px 0 0;line-height:1.55;">${escapeHtml(a.excerpt)}</div>` : ""}
      ${metaLine(a)}
      ${actions(summaryLink, a.url, domain)}
    </td></tr>
  </table>`;
}

/** Standard card — text left, thumbnail right. */
function renderItem(a: Article, appUrl: string): string {
  const summaryLink = `${appUrl}/article/${a.id}`;
  const domain = hostname(a.url);
  const imageCell = a.image_url
    ? `<td class="stack thumb-cell" width="132" valign="top" style="padding-right:16px;">
        <img src="${escapeHtml(a.image_url)}" alt="${escapeHtml(a.title)}" width="116" class="thumb" style="display:block;width:116px;max-width:116px;height:auto;border-radius:10px;border:0;" />
      </td>`
    : "";

  return `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:14px;border:1px solid #eceef1;border-radius:14px;background:#ffffff;">
    <tr><td class="pad" style="padding:18px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
        ${imageCell}
        <td class="stack" valign="top">
          ${categoryPill(a.category)}
          <a href="${summaryLink}" style="display:block;margin-top:10px;font-size:17px;font-weight:700;color:#111111;text-decoration:none;line-height:1.35;">${escapeHtml(a.title)}</a>
          ${a.excerpt ? `<div style="font-size:14px;color:#6b7280;margin:6px 0 0;line-height:1.5;">${escapeHtml(a.excerpt)}</div>` : ""}
          ${metaLine(a)}
          ${actions(summaryLink, a.url, domain)}
        </td>
      </tr></table>
    </td></tr>
  </table>`;
}

export function renderDigestHtml(articles: Article[], appUrl: string): string {
  const [hero, ...rest] = articles;
  const heroHtml = hero ? renderHero(hero, appUrl) : "";
  const restHtml = rest.map((a) => renderItem(a, appUrl)).join("");

  const headerDate = fmtDate(new Date(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const count = `${articles.length} new article${articles.length === 1 ? "" : "s"}`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Marketing Digest</title>
  <style>
    body { margin:0; padding:0; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    img { -ms-interpolation-mode:bicubic; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .container { padding:16px 12px !important; }
      .pad { padding:16px !important; }
      .stack { display:block !important; width:100% !important; padding-right:0 !important; }
      .thumb-cell { padding-right:0 !important; padding-bottom:14px !important; }
      .thumb { width:100% !important; max-width:100% !important; height:auto !important; border-radius:12px !important; }
      .hero-title { font-size:20px !important; line-height:1.3 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#f6f7f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <div class="container" style="max-width:640px;margin:0 auto;padding:24px 16px;">

    <!-- Gradient header -->
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-radius:18px;overflow:hidden;background:#059669;background-image:linear-gradient(135deg,#059669 0%,#10b981 55%,#14b8a6 100%);">
      <tr><td style="padding:28px 26px;">
        <div style="font-size:26px;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">📈 Marketing Digest</div>
        <div style="font-size:13px;color:#d1fae5;margin-top:6px;">${count} &middot; ${headerDate}</div>
      </td></tr>
    </table>

    <div style="height:8px;"></div>
    ${heroHtml}
    ${restHtml}

    <div style="text-align:center;color:#aaaaaa;font-size:12px;margin-top:20px;line-height:1.6;">
      Automated daily PPC/SEO digest<br/>tap any headline for an AI summary
    </div>
  </div>
</body></html>`;
}

export async function sendDigest(articles: Article[]): Promise<void> {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const html = renderDigestHtml(articles, appUrl);
  const today = fmtDate(new Date(), { day: "numeric", month: "short", year: "numeric" });

  const { error } = await resend.emails.send({
    from: process.env.DIGEST_FROM_EMAIL!,
    to: process.env.DIGEST_TO_EMAIL!,
    subject: `📈 Marketing Digest — ${today} (${articles.length} new)`,
    html,
  });

  if (error) {
    throw new Error(`Resend error: ${JSON.stringify(error)}`);
  }
}
