import { useEffect } from 'react';

export const SITE_URL = 'https://shouvikdasprojects.github.io/overanime';
export const SITE_NAME = 'OverAnime';

interface SeoOptions {
  title: string;
  description: string;
  image?: string;
  path?: string;
  type?: 'website' | 'article' | 'video.tv_show' | 'video.movie' | 'book' | 'profile';
  keywords?: string[];
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

function setJsonLd(id: string, data?: SeoOptions['jsonLd']) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = id;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export function useSeo(options: SeoOptions) {
  useEffect(() => {
    const fullTitle = options.title.includes(SITE_NAME)
      ? options.title
      : `${options.title} — ${SITE_NAME}`;
    const desc = (options.description || 'Discover Anime, Manga, Manhwa, Light Novels, Characters, Schedules & News on OverAnime.').slice(0, 220);
    const canonical = options.path
      ? `${SITE_URL}${options.path.startsWith('/') ? options.path : `/${options.path}`}`
      : window.location.href;
    const ogImage = options.image || `${SITE_URL}/favicon.svg`;

    document.title = fullTitle;
    setCanonical(canonical);

    setMeta('name', 'description', desc);
    if (options.keywords && options.keywords.length > 0) {
      setMeta('name', 'keywords', options.keywords.join(', '));
    }

    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', options.type || 'website');
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:image', ogImage);

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', ogImage);

    setJsonLd('oa-dynamic-jsonld', options.jsonLd);

    return () => {
      setJsonLd('oa-dynamic-jsonld', undefined);
    };
  }, [options.title, options.description, options.image, options.path, options.type, options.keywords, options.jsonLd]);
}
