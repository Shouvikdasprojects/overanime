export type MediaType = 'ANIME' | 'MANGA';

export type MediaFormat =
  | 'TV'
  | 'TV_SHORT'
  | 'MOVIE'
  | 'SPECIAL'
  | 'OVA'
  | 'ONA'
  | 'MUSIC'
  | 'MANGA'
  | 'NOVEL'
  | 'ONE_SHOT';

export type MediaStatus =
  | 'FINISHED'
  | 'RELEASING'
  | 'NOT_YET_RELEASED'
  | 'CANCELLED'
  | 'HIATUS';

export type MediaSeason = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';

export interface MediaTitle {
  romaji?: string | null;
  english?: string | null;
  native?: string | null;
  userPreferred?: string | null;
}

export interface MediaCoverImage {
  extraLarge?: string | null;
  large?: string | null;
  medium?: string | null;
  color?: string | null;
}

export interface MediaDate {
  year?: number | null;
  month?: number | null;
  day?: number | null;
}

export interface MediaTrailer {
  id?: string | null;
  site?: string | null;
  thumbnail?: string | null;
}

export interface NextAiringEpisode {
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
}

export interface AniListMedia {
  id: number;
  idMal?: number | null;
  type: MediaType;
  format?: MediaFormat | null;
  status?: MediaStatus | null;
  title: MediaTitle;
  description?: string | null;
  season?: MediaSeason | null;
  seasonYear?: number | null;
  startDate?: MediaDate | null;
  endDate?: MediaDate | null;
  episodes?: number | null;
  duration?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  countryOfOrigin?: string | null;
  source?: string | null;
  coverImage?: MediaCoverImage | null;
  bannerImage?: string | null;
  genres?: string[];
  averageScore?: number | null;
  meanScore?: number | null;
  popularity?: number | null;
  favourites?: number | null;
  trending?: number | null;
  isAdult?: boolean;
  trailer?: MediaTrailer | null;
  nextAiringEpisode?: NextAiringEpisode | null;
  studios?: {
    nodes: Array<{
      id: number;
      name: string;
      isAnimationStudio?: boolean;
    }>;
  } | null;
}

export interface AniListCharacterEdge {
  id?: number;
  role?: string | null;
  node: {
    id: number;
    name: { full?: string | null; native?: string | null };
    image?: { large?: string | null; medium?: string | null };
  };
  voiceActors?: Array<{
    id: number;
    name: { full?: string | null };
    languageV2?: string | null;
    image?: { large?: string | null; medium?: string | null };
  }>;
}

export interface AniListRelationEdge {
  id?: number;
  relationType?: string | null;
  node: AniListMedia;
}

export interface AniListExternalLink {
  id: number;
  url: string;
  site: string;
  type?: string | null;
  color?: string | null;
  icon?: string | null;
  language?: string | null;
  notes?: string | null;
}

export interface AniListMediaDetail extends AniListMedia {
  synonyms?: string[];
  hashtag?: string | null;
  rankings?: Array<{
    id: number;
    rank: number;
    type: string;
    context: string;
    allTime?: boolean;
    season?: MediaSeason | null;
    year?: number | null;
  }>;
  tags?: Array<{
    id: number;
    name: string;
    rank?: number | null;
    isMediaSpoiler?: boolean;
  }>;
  characters?: {
    edges: AniListCharacterEdge[];
  };
  staff?: {
    edges: Array<{
      role?: string | null;
      node: {
        id: number;
        name: { full?: string | null };
        image?: { medium?: string | null; large?: string | null };
      };
    }>;
  };
  relations?: {
    edges: AniListRelationEdge[];
  };
  streamingEpisodes?: Array<{
    title?: string | null;
    thumbnail?: string | null;
    url?: string | null;
    site?: string | null;
  }>;
  recommendations?: {
    nodes: Array<{
      id: number;
      rating?: number | null;
      mediaRecommendation: AniListMedia | null;
    }>;
  };
  externalLinks?: AniListExternalLink[];
}

export interface AiringScheduleEntry {
  id: number;
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
  media: AniListMedia;
}

export interface PageInfo {
  total?: number;
  currentPage?: number;
  lastPage?: number;
  hasNextPage?: boolean;
  perPage?: number;
}

export interface AniListCharacterDetail {
  id: number;
  name: {
    full?: string | null;
    native?: string | null;
    alternative?: string[];
    alternativeSpoiler?: string[];
  };
  image?: {
    large?: string | null;
    medium?: string | null;
  };
  description?: string | null;
  gender?: string | null;
  dateOfBirth?: MediaDate | null;
  age?: string | null;
  bloodType?: string | null;
  favourites?: number | null;
  siteUrl?: string | null;
  media?: {
    edges: Array<{
      id?: number;
      characterRole?: string | null;
      node: AniListMedia;
      voiceActors?: Array<{
        id: number;
        name: { full?: string | null; native?: string | null };
        languageV2?: string | null;
        image?: { large?: string | null; medium?: string | null };
      }>;
    }>;
  };
}

export interface AniListStaffDetail {
  id: number;
  name: {
    full?: string | null;
    native?: string | null;
    alternative?: string[];
  };
  languageV2?: string | null;
  image?: {
    large?: string | null;
    medium?: string | null;
  };
  description?: string | null;
  primaryOccupations?: string[];
  gender?: string | null;
  dateOfBirth?: MediaDate | null;
  dateOfDeath?: MediaDate | null;
  age?: number | null;
  yearsActive?: number[];
  homeTown?: string | null;
  bloodType?: string | null;
  favourites?: number | null;
  siteUrl?: string | null;
  characterMedia?: {
    edges: Array<{
      id?: number;
      characterRole?: string | null;
      characters?: Array<{
        id: number;
        name: { full?: string | null };
        image?: { large?: string | null; medium?: string | null };
      }>;
      node: AniListMedia;
    }>;
  };
  staffMedia?: {
    edges: Array<{
      id?: number;
      staffRole?: string | null;
      node: AniListMedia;
    }>;
  };
}

export interface AnimeHomeBundle {
  trending: AniListMedia[];
  popular: AniListMedia[];
  rated: AniListMedia[];
  seasonal: AniListMedia[];
  upcoming: AniListMedia[];
  movies: AniListMedia[];
  season: MediaSeason;
  year: number;
  nextSeason: MediaSeason;
  nextYear: number;
}

export interface MangaHomeBundle {
  popular: AniListMedia[];
  rated: AniListMedia[];
  manhwa: AniListMedia[];
  manhua: AniListMedia[];
  novels: AniListMedia[];
}
