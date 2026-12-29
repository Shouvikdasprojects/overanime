import fs from 'node:fs';
import path from 'node:path';

const CHANNELS = [
  { id: 'UCYYhAzgWuxPauRXdPpLAX3Q', name: 'Muse India', defaultLang: 'hindi' },
  { id: 'UC67pLBZ_z4Gd46t6mW7uHjA', name: 'Ani-One India', defaultLang: 'hindi' },
  { id: 'UCGbshtvS9t-8CW11W7TooQg', name: 'Muse Asia', defaultLang: 'sub' },
  { id: 'UC0wNSTMWIL3qaorLx0jie6A', name: 'Ani-One Asia', defaultLang: 'sub' },
];

const OUT_PATH = path.resolve(process.cwd(), 'public', 'data', 'official-youtube.json');

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function decodeXml(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function detectLang(title, channelName, defaultLang) {
  const t = title.toLowerCase();
  if (/hindi|हिन्दी|hin\s*dub|hindi\s*dub/i.test(t)) return 'hindi';
  if (/english\s*dub|\beng\s*dub\b/i.test(t)) return 'dub';
  if (channelName === 'Muse India' && !/japanese|sub\s*only/i.test(t)) return defaultLang;
  return 'sub';
}

function parseEntry(rawTitle) {
  const title = decodeXml(rawTitle).trim();
  // Skip shorts, PVs, trailers, greetings, songs
  if (/#shorts|\bpv\b|trailer|teaser|greeting|opening|\bop\b|ending|\bed\b|clip|highlight|recap/i.test(title)) {
    return null;
  }

  // Extract anime name inside 《...》 or before "- Episode" / "EP" / "#"
  let animeName = '';
  const bracketMatch = title.match(/[《「【]([^》」】]+)[》」】]/);
  if (bracketMatch && !/muse|ani-one|hindi|eng|sub|dub/i.test(bracketMatch[1])) {
    animeName = bracketMatch[1];
  } else {
    animeName = title.split(/\s*[-–|]\s*(?:ep(?:isode)?\.?\s*\d+|#\d+|hindi)/i)[0];
  }

  // Extract episode number
  const epMatch =
    title.match(/(?:episode|ep\.?)\s*(\d{1,4})/i) ||
    title.match(/#(\d{1,4})\b/) ||
    title.match(/\b(\d{1,3})\s*(?:\[|\(|hindi|eng|sub)/i);

  const ep = epMatch ? Number(epMatch[1]) : null;
  const slug = slugify(
    animeName
      .replace(/\[.*?\]|\(.*?\)/g, '')
      .replace(/muse\s*(india|asia)|ani-one\s*asia/gi, '')
      .replace(/hindi\s*dub(?:bed)?/gi, '')
      .trim()
  );

  if (!slug || slug.length < 2 || !ep) return null;
  return { slug, ep, title };
}

function extractEntriesFromRss(xml) {
  const out = [];
  const blocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  for (const block of blocks) {
    const vid = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = (block.match(/<title>([^<]+)<\/title>/) || [])[1];
    const published = (block.match(/<published>([^<]+)<\/published>/) || [])[1];
    if (vid && title) {
      out.push({ videoId: vid.trim(), rawTitle: title, published: published || new Date().toISOString() });
    }
  }
  return out;
}

async function main() {
  let existing = { updatedAt: new Date().toISOString(), channels: [], items: {} };
  try {
    if (fs.existsSync(OUT_PATH)) {
      existing = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    }
  } catch {
    // start fresh
  }

  const items = { ...(existing.items || {}) };
  let added = 0;

  for (const ch of CHANNELS) {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      const res = await fetch(rssUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        console.warn(`[sync] ${ch.name} HTTP ${res.status} — keeping existing entries`);
        continue;
      }
      const xml = await res.text();
      const entries = extractEntriesFromRss(xml);
      console.log(`[sync] ${ch.name}: fetched ${entries.length} RSS entries`);

      for (const e of entries) {
        const parsed = parseEntry(e.rawTitle);
        if (!parsed) continue;
        const lang = detectLang(parsed.title, ch.name, ch.defaultLang);
        if (!items[parsed.slug]) items[parsed.slug] = {};
        if (!items[parsed.slug][lang]) items[parsed.slug][lang] = {};
        const key = String(parsed.ep);
        if (!items[parsed.slug][lang][key]) added++;
        items[parsed.slug][lang][key] = {
          videoId: e.videoId,
          channel: ch.name,
          title: parsed.title,
          published: e.published,
        };
      }
    } catch (err) {
      console.warn(`[sync] ${ch.name} failed:`, err instanceof Error ? err.message : err);
    }
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const payload = {
    updatedAt: new Date().toISOString(),
    channels: CHANNELS.map((c) => ({ name: c.name, id: c.id })),
    items,
  };
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`[sync] Done. Added/updated ${added} new episodes. Total anime slugs: ${Object.keys(items).length}`);
}

main();
