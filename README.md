# OverAnime

> A fast, cinematic, touch-friendly **Anime, Manga, Manhwa, Manhua & Light Novel** discovery web app powered **100% by the AniList GraphQL API** — built for **GitHub Pages** (`github.io`) with zero backend required.

![License](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge)
![API](https://img.shields.io/badge/Data-AniList%20GraphQL%20API-02A9FF?style=for-the-badge)
![Deploy](https://img.shields.io/badge/Deploy-GitHub%20Pages-181717?style=for-the-badge&logo=github)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript)

🌐 **Live Demo:** https://shouvikdasprojects.github.io/overanime/  
📦 **Repository:** https://github.com/Shouvikdasprojects/overanime

---

## Features

- **100% AniList GraphQL API Powered** — All anime, manga, manhwa, manhua, light novels, airing schedules, characters, voice actors, studios, trailers, relations, recommendations, and external streaming links come directly from `https://graphql.anilist.co`.
- **Smart Batched Queries & Browser Caching** — Combines home page sections into single GraphQL requests, deduplicates in-flight calls, handles HTTP 429 retries, and caches results in memory + `localStorage`.
- **Local Browser Auth (Login / Sign Up / Logout)** — Create multiple profiles and sign in/out entirely inside your browser (`localStorage`). Passwords are hashed locally with SHA-256. Each profile keeps its own private library, favorites, progress, and watch history even after logging out or reloading.
- **Full Personal Library & Tracker** — Track status (`Watching`, `Plan to Watch`, `Completed`, `On Hold`, `Dropped`), increment episode/chapter progress (`+1`), mark favorites, and **Export / Import JSON backups**.
- **Discover & Advanced Catalog Filters** — Filter Anime or Manga by Genre, Format (`TV`, `Movie`, `OVA`, `ONA`, `Special`, `Manga`, `Novel`, `One-Shot`), Status, Year, and Sort (`Trending`, `Popular`, `Top Rated`, `Favorites`, `Newest`).
- **Live Weekly Airing Schedule** — 7-day release calendar with episode numbers, studios, scores, and countdowns in your local timezone.
- **Manga, Manhwa, Manhua & Light Novel Hub** — Dedicated explorer for Japanese Manga, Korean Manhwa, Chinese Manhua, Light Novels, and One-Shots.
- **Official Trailers & Licensed Streaming Links** — Watch official YouTube/Dailymotion trailers and jump straight to legal streaming platforms listed on AniList.
- **Official Free Hindi Dub Detection** — Automatically displays a **Hindi Dub** tab when an official licensed Hindi dub (e.g. **Muse India** / **Muse Hindi Dub** on YouTube or AniList-listed Hindi links) is available, with direct ad-free YouTube playlist playback.
- **Smart Playback Controls & Local Resume** — Includes **Auto-Play**, **Auto-Next**, `-10s` / `+10s` seek, live playback timer, local **Resume from last position** (`localStorage`), and responsive **Fullscreen** with automatic landscape rotation on supported mobile & tablet browsers (for local video files and official embeds).
- **Ultra-Responsive & Zero-Lag Touch UI** — Designed for phones, tablets, and desktops with `touch-action: manipulation`, swipeable Hero Carousel, thumb-friendly mobile bottom navigation bar, and lightweight hardware-accelerated transitions.

---

## Project Structure

```text
overanime/
├── .github/workflows/deploy.yml   # Automated GitHub Pages build & deploy
├── public/
│   ├── .nojekyll                  # Disable Jekyll processing on GitHub Pages
│   └── favicon.svg                # Brand icon
├── src/
│   ├── components/                # Navbar, Footer, HeroCarousel, MediaCard, AuthModal, SearchModal, etc.
│   ├── lib/
│   │   ├── anilistClient.ts       # Batched & cached AniList GraphQL client
│   │   ├── auth.ts                # Local browser authentication & profile manager
│   │   ├── hindiDub.ts            # Official Hindi dub detector (AniList + Muse India)
│   │   ├── playbackProgress.ts    # Local resume timestamp manager
│   │   ├── storage.ts             # Per-profile watchlist, tracker, history & backup
│   │   └── toast.ts               # Lightweight toast notifications
│   ├── pages/                     # Home, Manga, Discover, Schedule, Detail, Watch, Watchlist, API Credits
│   ├── types/anilist.ts           # Complete TypeScript interfaces for AniList GraphQL
│   ├── App.tsx                    # BrowserRouter + Lazy Routes + ErrorBoundary + modals
│   └── index.css                  # Tailwind v4 + touch-first glass UI styles
├── index.html
├── LICENSE                        # MIT License
├── package.json
└── vite.config.ts                 # Relative base ('./') + manual chunk splitting
```

---

## Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Shouvikdasprojects/overanime.git
cd overanime

# 2. Install dependencies
npm install

# 3. Run the development server
npm run dev

# 4. Type-check and build for production
npm run build

# 5. Run linter
npm run lint
```

---

## GitHub Pages Deployment

This project is pre-configured for **GitHub Pages** (`github.io`):

1. Push your code to the `main` branch.
2. In your GitHub repository go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) automatically builds `dist/` and deploys to:
   **`https://shouvikdasprojects.github.io/overanime/`**

Because `vite.config.ts` uses `base: '/overanime/'` in production, `App.tsx` uses `BrowserRouter`, and `public/404.html` handles SPA redirects, all URLs are **100% clean (no `#` hash)** and deep links work on GitHub Pages without 404 errors.

---

## Data Attribution & Privacy

- All media metadata is provided directly by the official **[AniList GraphQL API](https://docs.anilist.co)**.
- OverAnime does **not** host, store, or stream copyrighted video files.
- All user accounts, watchlists, favorites, and viewing history are stored strictly in the visitor's own browser (`localStorage`). No external backend or database is used.

---

## Contact

- **Name:** Shouvik Das
- **Email:** [shouvikdaswork@gmail.com](mailto:shouvikdaswork@gmail.com)
- **Portfolio:** [https://shouvikdasportfolio.qzz.io](https://shouvikdasportfolio.qzz.io)

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

Copyright (c) 2026 **Shouvik Das**
