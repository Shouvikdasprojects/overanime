export const EMBED_ORIGIN = 'https://zokoanime.video';
export const EMBED_STREAM_BASE = `${EMBED_ORIGIN}/stream`;

export type EmbedSource = 'anilist' | 'mal';
export type EmbedTrack = 'sub' | 'hsub' | 'dub';

export interface EmbedOptions {
  source: EmbedSource;
  id: number;
  episode: number;
  track: EmbedTrack;
  color?: string;
  autoplay?: boolean;
  autoSkip?: boolean;
  autoNext?: boolean;
  startTime?: number;
}

export function buildEmbedUrl({
  source,
  id,
  episode,
  track,
  color = '38bdf8',
  autoplay = false,
  autoSkip = true,
  autoNext = true,
  startTime,
}: EmbedOptions): string {
  const safeEp = Math.max(1, Math.floor(episode));
  const cleanColor = color.replace(/^#/, '');
  const params = new URLSearchParams();
  if (cleanColor) params.set('color', cleanColor);
  params.set('autoplay', autoplay ? '1' : '0');
  params.set('asi', autoSkip ? '1' : '0');
  params.set('autonext', autoNext ? '1' : '0');
  if (typeof startTime === 'number' && startTime > 0) {
    params.set('time', String(Math.floor(startTime)));
  }
  return `${EMBED_STREAM_BASE}/${source}/${id}/${safeEp}/${track}?${params.toString()}`;
}

export interface EmbedPlayerEvent {
  type?: string;
  event?: string;
  data?: unknown;
  [key: string]: unknown;
}

export function parseEmbedMessage(event: MessageEvent): EmbedPlayerEvent | null {
  if (event.origin !== EMBED_ORIGIN) return null;
  if (!event.data) return null;
  if (typeof event.data === 'string') {
    try {
      const parsed = JSON.parse(event.data);
      if (parsed && typeof parsed === 'object') return parsed as EmbedPlayerEvent;
    } catch {
      return { type: event.data };
    }
    return null;
  }
  if (typeof event.data === 'object') {
    return event.data as EmbedPlayerEvent;
  }
  return null;
}
