import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');
const SITE_URL = 'https://shouvikdasprojects.github.io/overanime';
const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripHtml(s) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTitle(media) {
  return media?.title?.english || media?.title?.userPreferred || media?.title?.romaji || 'Untitled';
}

function getImage(media) {
  return media?.bannerImage || media?.coverImage?.extraLarge || media?.coverImage?.large || `${SITE_URL}/favicon.svg`;
}

function getCurrentSeason(date = new Date()) {
  const m = date.getMonth();
  const year = date.getFullYear();
  if (m <= 2) return { season: 'WINTER', year };
  if (m <= 5) return { season: 'SPRING', year };
  if (m <= 8) return { season: 'SUMMER', year };
  return { season: 'FALL', year };
}

function injectMeta(baseHtml, meta) {
  let html = baseHtml;
  const title = escapeHtml(meta.title);
  const desc = escapeHtml(meta.description);
  const img = escapeHtml(meta.image);
  const url = escapeHtml(meta.url);
  const ogType = escapeHtml(meta.ogType);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${desc}" />`);
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${url}" />`);
  html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${title}" />`);
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${desc}" />`);
  html = html.replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${ogType}" />`);
  html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${url}" />`);
  html = html.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${img}" />`);
  html = html.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${title}" />`);
  html = html.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${desc}" />`);
  html = html.replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${img}" />`);

  return html;
}

async function fetchTopMedia() {
  const { season, year } = getCurrentSeason();
  const fields = `
    id
    type
    format
    title { english romaji userPreferred }
    description(asHtml: false)
    coverImage { extraLarge large }
    bannerImage
    averageScore
    genres
  `;

  const query = `
    query OgPreRender($season: MediaSeason, $year: Int) {
      trending: Page(page: 1, perPage: 35) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${fields} }
      }
      popular: Page(page: 1, perPage: 35) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${fields} }
      }
      seasonal: Page(page: 1, perPage: 30) {
        media(type: ANIME, season: $season, seasonYear: $year, sort: POPULARITY_DESC, isAdult: false) { ${fields} }
      }
      manga: Page(page: 1, perPage: 30) {
        media(type: MANGA, sort: POPULARITY_DESC, isAdult: false) { ${fields} }
      }
    }
  `;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { season, year } }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    const json = await res.json();
    const d = json?.data || {};
    return [
      ...(d.trending?.media || []),
      ...(d.popular?.media || []),
      ...(d.seasonal?.media || []),
      ...(d.manga?.media || []),
    ];
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  if (!fs.existsSync(INDEX_PATH)) {
    console.warn('[og] dist/index.html not found — skipping OG pre-render.');
    return;
  }

  const baseHtml = fs.readFileSync(INDEX_PATH, 'utf8');
  let list = [];
  try {
    list = await fetchTopMedia();
  } catch (err) {
    console.warn('[og] Could not reach AniList — skipping OG pre-render:', err instanceof Error ? err.message : err);
    return;
  }

  const seen = new Set();
  const sitemapUrls = [];
  let count = 0;

  for (const media of list) {
    if (!media?.id) continue;
    const kind = media.type === 'MANGA' ? 'manga' : 'anime';
    const title = getTitle(media);
    const slug = slugify(title);
    const key = `${kind}/${slug}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const url = `${SITE_URL}/${key}`;
    const rawDesc = stripHtml(media.description);
    const description =
      (rawDesc ? rawDesc.slice(0, 180) : `Explore ${title} episodes, characters, cast, trailer & official streaming links on OverAnime.`) +
      (media.averageScore ? ` • Score ${(media.averageScore / 10).toFixed(1)}/10` : '');

    const pageHtml = injectMeta(baseHtml, {
      title: `${title} — ${kind === 'manga' ? 'Manga, Chapters & Info' : 'Watch Guide, Episodes & Cast'} | OverAnime`,
      description,
      image: getImage(media),
      url,
      ogType: kind === 'manga' ? 'book' : media.format === 'MOVIE' ? 'video.movie' : 'video.tv_show',
    });

    const outDir = path.join(DIST_DIR, kind, slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf8');
    sitemapUrls.push(url);
    count++;
  }

  // Append generated URLs to dist/sitemap.xml for stronger Google indexing
  if (fs.existsSync(SITEMAP_PATH) && sitemapUrls.length > 0) {
    const sitemap = fs.readFileSync(SITEMAP_PATH, 'utf8');
    const additions = sitemapUrls
      .map((u) => `  <url>\n    <loc>${escapeHtml(u)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`)
      .join('\n');
    const updated = sitemap.replace('</urlset>', `${additions}\n</urlset>`);
    fs.writeFileSync(SITEMAP_PATH, updated, 'utf8');
  }

  console.log(`[og] Pre-rendered ${count} static OG preview pages + updated dist/sitemap.xml!`);
}

main();
