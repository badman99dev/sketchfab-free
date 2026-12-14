# Sketchfab Free

Search, preview in 3D and **download free downloadable 3D models** from Sketchfab.
Built with Next.js and deployable to Vercel. Includes a serverless API under `/api`.

## Features

- 🔎 Search only **free downloadable** models (with sort, category, license, animated, staff-picked filters)
- 🖼️ In-page **3D preview** using the Sketchfab embed viewer
- ⬇️ **Download** in GLB / glTF / USDZ / original source
- 🧩 Clean JSON **API** at `/api` (see below)
- 🔐 Token kept **server-side** only (via env var)

## Local dev

```bash
npm install
cp .env.example .env.local   # put your SKETCHFAB_TOKEN inside
npm run dev                  # http://localhost:3000
```

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. Import the repo on [vercel.com/new](https://vercel.com/new).
3. Add environment variable `SKETCHFAB_TOKEN` = your Sketchfab API token.
4. Deploy. Done.

Or with the CLI:

```bash
npm i -g vercel
vercel            # link + preview deploy
vercel env add SKETCHFAB_TOKEN
vercel --prod
```

## API

| Endpoint | Description |
| --- | --- |
| `GET /api` | API index / docs (JSON) |
| `GET /api/search?q=&sort=&count=&cursor=&category=&license=&tags=&animated=&staffpicked=&user=` | Search free downloadable models |
| `GET /api/model?uid=` | Model detail + available download formats |
| `GET /api/download?uid=&format=glb&direct=1` | Get signed download URL (or 302 redirect) |

Example:

```
/api/search?q=dragon&sort=-likeCount&count=12
/api/download?uid=bda2c373806747a28812c9d88bf55dfa&format=glb&direct=1
```

## Notes

- Only models with `isDownloadable = true` are ever returned.
- Download links are short-lived signed URLs generated on demand.
- Please respect each model's license (shown in the viewer).

Data & viewer by [Sketchfab](https://sketchfab.com).
