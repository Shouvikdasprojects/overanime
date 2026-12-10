export interface Titles {
  primary?: string;
  english?: string | null;
  romaji?: string | null;
  native?: string | null;
  synonyms?: string[];
}

export interface MediaImages {
  poster?: string | null;
  backdrop?: string | null;
  logo?: string | null;
  cover?: string | null;
  banner?: string | null;
}

export interface GenreTag {
  _id?: string;
  name: string;
  slug?: string;
  icon?: string;
}

export interface TrailerInfo {
  id?: string | null;
  site?: string | null;
  url?: string | null;
  embedUrl?: string | null;
  thumbnail?: string | null;
  title?: string | null;
}

export interface ScoresInfo {
  anilist?: {
    score?: number | null;
    favorites?: number | null;
    popularity?: number | null;
  };
  mal?: {
    score?: number | null;
    scoredBy?: number | null;
    rank?: number | null;
    popularity?: number | null;
    members?: number | null;
  };
  combinedAverage?: number | null;
}

export interface LicensingInfo {
  isOfficiallyLicensed?: boolean;
  notice?: string;
  platforms?: Array<{
    name: string;
    type?: string;
    url?: string;
  }>;
}

export interface EpisodeItem {
  episodeNumber: number;
  season?: number;
  partName?: string;
  title?: {
    english?: string | null;
    romaji?: string | null;
  } | string | null;
  airDate?: string | null;
  durationMinutes?: number | null;
  isFiller?: boolean;
  synopsis?: string | null;
  thumbnail?: string | null;
}

export interface TimelinePart {
  partId?: string | number;
  partName?: string;
  order?: number;
  format?: string | null;
  year?: number | null;
  status?: string | null;
  durationMinutes?: number | null;
  episodeCount?: number | null;
  isCanon?: boolean;
  watchPriority?: string;
  ids?: {
    aniId?: number | null;
    malId?: number | null;
    tmdbId?: number | null;
  };
  images?: MediaImages;
  languages?: {
    audioDubs?: string[];
    subtitles?: string[];
  };
  licensing?: LicensingInfo;
  scores?: ScoresInfo;
  trailer?: TrailerInfo | null;
  episodes?: EpisodeItem[];
}

export interface FranchiseSummary {
  _id?: string;
  slug: string;
  titles: Titles;
  overview?: string | null;
  images: MediaImages;
  startDate?: string | null;
  endDate?: string | null;
  totalEpisodes?: number | null;
  totalParts?: number | null;
  classification?: {
    demographic?: { name?: string; slug?: string; description?: string };
    genres?: GenreTag[];
    themes?: GenreTag[];
  };
  contentRating?: {
    ageClassification?: string;
    isAdult?: boolean;
    nsfw?: boolean;
    rating?: string;
  };
  timeline?: TimelinePart[];
  scores?: ScoresInfo;
}

export interface FranchiseDetail extends FranchiseSummary {
  background?: string | null;
  source?: string | null;
  studios?: Array<{
    studioId?: number;
    name: string;
    isMain?: boolean;
    isAnimationStudio?: boolean;
  }>;
  producers?: Array<{ name: string }>;
  externalLinks?: Array<{ site: string; type?: string; url: string }>;
  tags?: Array<{ name: string; rank?: number; isSpoiler?: boolean }>;
  mainCharacters?: Array<{
    characterId?: number;
    name?: { full?: string; native?: string };
    role?: string;
    image?: string;
  }>;
  relations?: Array<{
    id?: number;
    idMal?: number;
    type?: string;
    format?: string;
    relationType?: string;
    slug?: string;
    title?: string;
    image?: string;
    year?: number | null;
  }>;
  recommendations?: Array<{
    targetSlug: string;
    targetTitle: string;
    targetFormat?: string;
    targetPoster?: string;
    targetScore?: number | null;
    votes?: number;
  }>;
}

export interface TrailerHighlight {
  franchiseSlug: string;
  franchiseTitle: string;
  partName?: string;
  poster?: string | null;
  backdrop?: string | null;
  trailer: TrailerInfo;
}

export interface MangaEntry {
  _id?: string;
  slug: string;
  type: 'MANGA' | 'MANHWA' | 'MANHUA' | 'LIGHT_NOVEL' | 'WEB_NOVEL' | 'ONE_SHOT' | string;
  format?: string | null;
  titles: Titles;
  synopsis?: string | null;
  chapters?: number | null;
  volumes?: number | null;
  status?: string | null;
  releaseYear?: number | null;
  endYear?: number | null;
  countryOfOrigin?: string | null;
  demographic?: string | null;
  readingDirection?: string | null;
  isAdult?: boolean;
  ids?: {
    aniId?: number | null;
    malId?: number | null;
  };
  images: MediaImages;
  genres?: GenreTag[];
  tags?: Array<{ name: string; rank?: number }>;
  creators?: Array<{ id?: number; name: string; role?: string }>;
  characters?: Array<{ characterId?: number; name?: string; role?: string; image?: string }>;
  scores?: {
    dualCommunity?: {
      primary?: number | null;
      secondary?: number | null;
    };
    weightedAverage?: number | null;
    rank?: number | null;
    popularity?: number | null;
    favorites?: number | null;
  };
  adaptations?: Array<{
    id?: number;
    idMal?: number;
    type?: string;
    format?: string;
    relationType?: string;
    slug?: string;
    title?: string;
    status?: string;
    coverImage?: string;
  }>;
}

export interface MangaChapter {
  id: string;
  chapter?: string | null;
  volume?: string | null;
  title?: string | null;
  scanlationGroup?: string | null;
  isOfficial?: boolean;
  externalUrl?: string | null;
  releaseDate?: string | null;
}

export interface MangaChaptersResponse {
  slug: string;
  title: string;
  mangadexId?: string | null;
  status?: string | null;
  officialReadingUrl?: string | null;
  rawUrl?: string | null;
  language: string;
  totalChapters: number;
  page: number;
  limit: number;
  totalPages: number;
  chapters: MangaChapter[];
}

export interface ScheduleItem {
  airingAt: string;
  airingId?: number;
  episodeNumber?: number;
  totalEpisodes?: number | null;
  countdown?: string;
  timeUntilAiringSeconds?: number;
  studio?: string | null;
  anime: {
    aniId?: number;
    malId?: number;
    title?: Titles & { userPreferred?: string };
    format?: string;
    status?: string;
    genres?: string[];
    score?: number | null;
    coverImage?: string | null;
    bannerImage?: string | null;
    description?: string | null;
  };
}
