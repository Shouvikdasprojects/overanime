# OverAnime — Anime, Manga, Manhwa & Light Novel Discovery

**OverAnime** is a modern, dark-glass cinematic discovery web application for **Anime, Manga, Manhwa, Manhua, Light Novels, and Web Novels** — designed for speed, responsiveness across every screen size (iPhone, Android, iPad, Tablet, and Laptop), and zero-cost deployment on **Cloudflare Pages (Free Plan)**.

> **Powered 100% by the [AniNexus API Engine](https://aninexus-api-website.pages.dev/)** — Zero backend database, zero login walls, and 100% browser-private persistence.

---

## ✨ What Users & Visitors Get

### 1. Anime Discovery Hub (`/anime`)
- **Full-Bleed Cinematic Hero Carousel**: Auto-rotating featured anime with Ken Burns zoom, directional dark scrims, release year, episode count, dual-community score, **Play Now**, **Watch Later**, and **Info** actions.
- **TOP 10 CONTENT TODAY**: Oversized outlined rank numerals (`1–10`) layered behind uniform 2:3 poster cards.
- **Curated Carousels & Ranked Catalogs**: **Popular**, **Trending**, **Top Rated**, and **Seasonal** rows with dedicated `View more` paginated catalog pages (`/catalog/:type`).
- **Anime Detail Pages (`/anime/:slug`)**: Synopsis, genres, studios, scores, inline YouTube trailer toggle, **Episodes** horizontal carousel, **Seasons & Watch Order**, linked **Source Manga / Novel Adaptations**, and **Recommended Anime**.

### 2. Manga, Manhwa & Novel Hub (`/manga`)
- Dedicated hub replacing traditional movie tabs with rich print & web-novel discovery:
  - **Category Filters**: `All Hubs`, `Manga`, `Manhwa`, `Manhua`, `Light Novels`, `Web Novels`, and `One-Shots`.
  - **Top 10 Manga & Manhwa**, **Popular**, **Trending Manhwa**, **Top Rated**, and **Light Novels & Web Novels** sections.
- **Manga Detail Pages (`/manga/:slug`)**: Cover & backdrop, creators, reading direction, dual scores, linked **Anime Adaptations**, **Chapters** (`EN` / `JA` / `KO` language switcher with official/external reading links), and recommendations.

### 3. Trailer-First Watch Experience (`/watch/:slug`)
- **Official Trailer Preview**: Plays the title's official YouTube trailer first with a prominent **Skip Trailer →** button.
- **Official Licensing Notice**: Once the trailer finishes or is skipped, OverAnime displays a clean glassmorphic notice explaining that **streaming is disabled because OverAnime does not hold an official streaming license**, while showing official licensed platform links and crediting the **AniNexus API Engine**.
- **Watch Controls**: Animated `SUB | DUB` segmented toggle, `Previous` / `Next Episode`, episode range selector, and searchable episode grid.

### 4. Zero-Database Browser Watchlist (`/watchlist`)
- **No Login / No Logout / No Account Required**: Clicking **+ Watch Later** saves Anime, Manga, and Novels directly to the user's own browser (`localStorage`), alongside **Continue Watching** history.

### 5. Live Search (`/` Shortcut & `/search`)
- Press `/` anywhere to open the blurred glass search modal with **Anime** and **Manga & Novels** tabs, expandable quick previews, and full search results.

### 6. Data Credits Page (`/data`)
- Dedicated **Data Credits from AniNexus** page accessible from the top navbar (`Data` button) and footer, featuring live rate-limit & browser cache monitoring, gateway health ping, API usage examples, and direct links to the AniNexus documentation.

---

## 🌐 Data Sources & AniNexus API Engine

All anime, manga, manhwa, light novel, episode, chapter, recommendation, and trailer data on **OverAnime** comes directly from the free, public **[AniNexus API](https://aninexus-api-website.pages.dev/)**:

- **Documentation & Interactive Playground**: [https://aninexus-api-website.pages.dev/](https://aninexus-api-website.pages.dev/)
- **REST API v1 Base URL**: `https://ani-nexus.onrender.com/api/v1`
- **Authentication**: **None required** (zero-token, CORS-enabled `Access-Control-Allow-Origin: *` for direct browser `fetch()`).
- **Rate Limit & Smart Client Protection**:
  - AniNexus enforces **90 requests / minute per IP** (`windowMs: 60000`).
  - OverAnime includes a built-in client-side rate-limit guard (`src/lib/aniNexusClient.ts`) with **in-memory + `localStorage` TTL caching**, **in-flight request deduplication**, and **HTTP `429` exponential backoff**, keeping normal browsing well under the limit.

### Key AniNexus Endpoints Used
| Feature | Endpoint |
| :--- | :--- |
| Top Anime (`trending`, `popular`, `rated`) | `GET /api/v1/top?type=trending&limit=20&page=1` |
| Seasonal Anime | `GET /api/v1/seasons/now?limit=20&page=1` |
| Anime Details, Timeline & Episodes | `GET /api/v1/series/:slug`, `/timeline`, `/episodes` |
| Anime Search | `GET /api/v1/search?q=...&limit=12` |
| Top Manga / Manhwa / Novels | `GET /api/v1/manga/top`, `/manga/manhwa`, `/manga` |
| Manga Details & Chapters | `GET /api/v1/manga/:slug`, `/chapters?language=en` |
| Gateway Health Check | `GET /health` |

> Want to build your own anime or manga app? Visit **[https://aninexus-api-website.pages.dev/](https://aninexus-api-website.pages.dev/)** for the full OpenAPI 3.1 spec, 44+ endpoints, TypeScript & Python SDKs, and live playground!

---

## 🚀 Local Development & Cloudflare Pages Deployment

### Run Locally
```bash
npm install
npm run dev
```

### Deploy to Cloudflare Pages (Free Plan)
1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select the repository.
3. Configure build settings:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. `public/_redirects` (`/* /index.html 200`) is already included for seamless SPA routing.

---

## 📬 Developer Contact
- **Developer**: Shouvik Das
- **Email**: [shouvikdaswork@gmail.com](mailto:shouvikdaswork@gmail.com)
- **GitHub**: [Shouvikdasprojects](https://github.com/Shouvikdasprojects)
