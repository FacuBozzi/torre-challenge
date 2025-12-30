# TorreLite

## [Quick Loom Demo](https://www.loom.com/share/3ca0cbc4a7fc480493131fa017935aef)

TorreLite is a desktop-first, Tinder-inspired experience for browsing job opportunities sourced from Torre. Users tune their search preferences, then swipe through a curated deck of openings with silky animations, swipe tracking, and quick access to key details such as compensation, company, location, and highlighted skills.

The repository is split into two folders:

- `front-end/`: Next.js 16 App Router project using TypeScript, Tailwind CSS v4 (via the new `@tailwindcss/postcss` plugin), and Framer Motion for deck animations.
- `back-end/`: Express + TypeScript API that proxies the public Torre Opportunities Search endpoint, normalizes filters, and exposes a simple JSON contract for the UI.

---

## Requirements

- Node.js 20+
- npm 10+

Recommended tooling:

- `ts-node-dev` (already in the backend dev deps) for hot reloading the API.
- Your preferred editor with Tailwind CSS and TypeScript support.

---

## Getting Started

```bash
git clone <repo-url>
cd torre-test
```

### 1. Back-end (Express API)

```bash
cd back-end
npm install
```

Available env vars:

| Variable        | Default              | Description                                        |
| --------------- | -------------------- | -------------------------------------------------- |
| `PORT`          | `4000`               | Port for the Express server                        |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Comma-separated list of origins allowed via CORS |

Run the API in dev mode:

```bash
npm run dev
```

Or build and run:

```bash
npm run build
npm start
```

Endpoints:

- `GET /health`: Liveness check.
- `POST /api/opportunities/search`: Accepts search preferences and forwards them to `https://search.torre.co/opportunities/_search`. The payload looks like:

```jsonc
{
  "keywordTerm": "Designer",
  "keywordLocale": "en",
  "languageTerm": "English",
  "languageFluency": "fully-fluent",
  "statusCode": "open",
  "skills": [
    { "text": "Design systems", "proficiency": "expert" },
    { "text": "Product design", "proficiency": "expert" }
  ]
}
```

### 2. Front-end (Next.js App)

```bash
cd front-end
npm install
```

`NEXT_PUBLIC_API_BASE_URL` should point to the Express server (`http://localhost:4000` during local development).

Run locally:

```bash
npm run dev
```

Build for production:

```bash
npm run build
npm start
```

---

## Usage Flow

1. Start the backend (`npm run dev` in `back-end/`).
2. Start the frontend (`npm run dev` in `front-end/`).
3. Visit `http://localhost:3000`.
4. Step 1 (Preferences):
   - Adjust keyword, language, fluency, status, and up to five skill/role filters.
   - See live telemetry that mirrors the payload sent to Torre.
   - Hit “Find matches” to trigger the backend search.
5. Step 2 (Deck):
   - Swipe right/left via buttons or drag gestures.
   - Likes/passes are tracked and shown in the sidebar.
   - Each card reveals job objective, company, location, compensation, and top skills.
   - “Reset & back to filters” returns you to Step 1.

When you like an opportunity (swiping right), its external application link opens in a new tab, making it easy to dive deeper without breaking the swipe flow.

---

## Tech Stack Highlights

- **Next.js 16 App Router** with TypeScript and Tailwind CSS v4.
- **Framer Motion** for the animated card stack and progress transitions.
- **Express + TypeScript** microservice to shield the front end from CORS and provide a stable contract for Torre’s API.

---

## Scripts Summary

### Back-end

| Script        | Description                         |
| ------------- | ----------------------------------- |
| `npm run dev` | `ts-node-dev` with hot reload       |
| `npm run build` | TypeScript build to `dist/`       |
| `npm start`   | Run compiled server (`dist/server`) |

### Front-end

| Script        | Description                            |
| ------------- | -------------------------------------- |
| `npm run dev` | Next.js development server             |
| `npm run lint` | ESLint via Next.js config             |
| `npm run build` | Production build (Turbopack)         |
| `npm start`   | Start Next.js in production mode       |

---

## Folder Structure (excerpt)

```
torre-test/
├── back-end/
│   ├── src/server.ts
│   ├── tsconfig.json
│   └── package.json
└── front-end/
    ├── src/app/page.tsx
    ├── next.config.ts
    ├── postcss.config.mjs
    └── package.json
```

---

## Notes & Next Steps

- The project intentionally separates API and UI so you can deploy them independently (e.g., Vercel for the front end, any Node host for the API).
- TorreLite currently focuses on Designers by default. Extend the form or backend normalization to cover more advanced filters (e.g., compensation bounds, remote-only).
- Consider persisting likes/passes (local storage or a backend database) if you want swipe history across sessions.

Enjoy swiping through curated jobs! If you have questions or want to extend the experience, feel free to iterate on either side of the stack. :)
