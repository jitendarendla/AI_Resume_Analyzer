# AI Resume Analyzer — Frontend

Next.js 16 (App Router) + React 19 + TypeScript UI using the Light Graphite design system (`Inter` + `JetBrains Mono`, Tailwind CSS v4).

## Scripts

```bash
npm install
npm run dev      # Local development server (http://localhost:3000)
npx tsc --noEmit # Strict TypeScript type-check
npm run build    # Production standalone bundle
npm run start    # Start production server
```

## Environment Variables (`frontend/.env.local`)

- `NEXT_PUBLIC_API_URL` — Backend FastAPI origin (defaults to `http://127.0.0.1:8000` via [next.config.ts](./next.config.ts) `/api/*` rewrites).
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Google OAuth 2.0 Web Client ID for sign-up and sign-in via [GoogleAuthButton.tsx](./src/components/ui/GoogleAuthButton.tsx).

See the root [README.md](../README.md) and [ARCHITECTURE.md](../ARCHITECTURE.md) for full setup and architecture details.
