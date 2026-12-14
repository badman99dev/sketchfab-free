export default function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=86400");
  res.status(200).json({
    name: "Sketchfab Free API",
    description:
      "Search, inspect and download free downloadable models from Sketchfab.",
    version: "1.0.0",
    endpoints: {
      "GET /api/search": {
        params: {
          q: "search query (string)",
          sort: "sort_by — -likeCount | -viewCount | -publishedAt | publishedAt",
          count: "results per page (default 24, max 24)",
          cursor: "pagination cursor from previous response `next`",
          category: "category slug, e.g. characters-creatures",
          license: "cc0 | by | by-sa | by-nc | by-nc-sa | by-nd | by-nc-nd",
          tags: "comma-separated tags",
          animated: "1 to only show animated",
          staffpicked: "1 to only show staff-picked",
          user: "username to filter by author",
          rigged: "1 = rigged only (has bones), 0 = not rigged. Enriches via internal metadata API (slower).",
        },
        returns: "{ results: Model[], next, previous }",
      },
      "GET /api/model": {
        params: { uid: "model uid (required)" },
        returns: "Model detail + available download formats with sizes",
      },
      "GET /api/download": {
        params: {
          uid: "model uid (required)",
          format: "glb | gltf | usdz | source (default glb)",
          direct: "1 to 302-redirect straight to the file",
        },
        returns: "{ url, size, format, filename } (signed URL, expires ~1h)",
      },
      "MCP /api/mcp": {
        transport: "Streamable HTTP (JSON-RPC 2.0)",
        tools: [
          "search_free_models(query, sort?, count?, cursor?, category?, license?, tags?, animated?, staffpicked?, rigged?)",
          "get_model(uid) — includes rig info (isRigged, morphs, animations)",
          "get_download_url(uid, format?)",
        ],
        connect: "https://<your-domain>/api/mcp",
      },
    },
    model: {
      uid: "string",
      name: "string",
      thumb: "thumbnail url",
      viewCount: "number",
      likeCount: "number",
      downloadable: "boolean",
      animated: "boolean",
      faceCount: "number",
      user: "{ username, displayName, profileUrl }",
      license: "{ label, slug, url }",
      rig: "{ isRigged, morph, animation, uvMapped, vertexColor, pbrType } (from internal metadata API)",
      viewerUrl: "string",
      embedUrl: "string",
      tags: "string[]",
    },
    example: "/api/search?q=dragon&sort=-likeCount&count=12",
  });
}
