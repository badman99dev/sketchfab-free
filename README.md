# Sketchfab Free

Search, preview in 3D and **download free downloadable 3D models** from Sketchfab.
Built with Next.js and deployable to Vercel. Includes a serverless API under `/api`.

## Features

- 🔎 Search only **free downloadable** models (with sort, category, license, animated, staff-picked filters)
- 🦴 **Rig detection** — filter rigged / non-rigged models and see `isRigged`, morph targets & animation counts (via Sketchfab's internal metadata endpoint)
- 🖼️ In-page **3D preview** using the Sketchfab embed viewer
- ⬇️ **Download** in GLB / glTF / USDZ / original source
- 🧩 Clean JSON **API** at `/api` (see below)
- 🤖 **MCP server** at `/api/mcp` (Streamable HTTP) — search / model info / download tools for AI agents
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
| `GET /api/search?...&rigged=1` | Only **rigged** models (has bones); `rigged=0` = only non-rigged |
| `GET /api/model?uid=` | Model detail + available download formats |
| `GET /api/download?uid=&format=glb&direct=1` | Get signed download URL (or 302 redirect) |
| `POST /api/mcp` | **MCP server** (Streamable HTTP) — `search_free_models`, `get_model`, `get_download_url` |

Example:

```
/api/search?q=dragon&sort=-likeCount&count=12
/api/download?uid=bda2c373806747a28812c9d88bf55dfa&format=glb&direct=1
```

## MCP server

Runs alongside the HTTP API at the same deployment, reusing the same shared
Sketchfab client code (`lib/sketchfab.js`).

**Endpoint:** `https://<your-domain>/api/mcp` (Streamable HTTP / JSON-RPC 2.0)

**Tools**

| Tool | Args | Returns |
| --- | --- | --- |
| `search_free_models` | `query`, `sort?`, `count?`, `cursor?`, `category?`, `license?`, `tags?`, `animated?`, `staffpicked?`, `rigged?` | List of free downloadable models + `next` cursor |
| `get_model` | `uid` | Full model detail + rig info (`isRigged`, `morph`, `animation`) + available download formats |
| `get_download_url` | `uid`, `format?` (glb/gltf/usdz/source) | Short-lived signed download URL |

> `rigged: true/false` filters by whether the model has a skeleton/armature. It enriches each result through Sketchfab's internal metadata endpoint (`/i/models/{uid}`), so it's a bit slower.

Connect from a Streamable-HTTP MCP client:

```json
{
  "mcpServers": {
    "sketchfab-free": { "url": "https://<your-domain>/api/mcp" }
  }
}
```

For stdio-only clients use [`mcp-remote`](https://www.npmjs.com/package/mcp-remote):

```json
{
  "mcpServers": {
    "sketchfab-free": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-domain>/api/mcp"]
    }
  }
}
```

## Notes

- Only models with `isDownloadable = true` are ever returned.
- Download links are short-lived signed URLs generated on demand.
- Please respect each model's license (shown in the viewer).

Data & viewer by [Sketchfab](https://sketchfab.com).
