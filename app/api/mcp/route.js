import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { api, slim, internalMeta, searchModels } from "../../../lib/sketchfab";

const SORTS = ["-likeCount", "-viewCount", "-publishedAt", "publishedAt"];

function text(obj) {
  return {
    content: [{ type: "text", text: JSON.stringify(obj, null, 2) }],
  };
}

function compactSearch(results) {
  return results.map((m) => ({
    uid: m.uid,
    name: m.name,
    author: m.user?.displayName || null,
    views: m.viewCount,
    likes: m.likeCount,
    animated: m.animated,
    faces: m.faceCount,
    license: m.license?.slug || m.license?.label || null,
    isRigged: m.isRigged ?? null,
    morphs: m.morph ?? null,
    thumb: m.thumb,
    viewUrl: m.viewerUrl,
  }));
}

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "search_free_models",
      {
        title: "Search free downloadable 3D models",
        description:
          "Search Sketchfab for free download-able 3D models. Returns uid, name, author, stats, license, rig info and a thumbnail URL. Use the `uid` with get_model / get_download_url. Paginate with the returned `next` cursor. Set `rigged` to true/false to filter by whether the model has a skeleton/armature (bones).",
        inputSchema: z.object({
          query: z.string().describe("Search text, e.g. 'dragon', 'chair'"),
          sort: z
            .enum(SORTS)
            .optional()
            .describe("Sort order (default -likeCount)"),
          count: z
            .number()
            .int()
            .min(1)
            .max(24)
            .optional()
            .describe("Results per page (default 12, max 24)"),
          cursor: z.string().optional().describe("Pagination cursor (next)"),
          category: z
            .string()
            .optional()
            .describe("Category slug, e.g. characters-creatures"),
          license: z
            .string()
            .optional()
            .describe("cc0 | by | by-sa | by-nc | by-nc-sa | by-nd | by-nc-nd"),
          tags: z.string().optional().describe("Comma-separated tags"),
          animated: z.boolean().optional().describe("Only animated models"),
          staffpicked: z.boolean().optional().describe("Only staff-picked"),
          rigged: z
            .boolean()
            .optional()
            .describe(
              "true = only rigged (has bones), false = only non-rigged. Omit for any. NOTE: filtering enriches each result via Sketchfab's internal metadata API and is slower."
            ),
        }),
      },
      async (args) => {
        const result = await searchModels({
          q: args.query,
          sort: args.sort || "-likeCount",
          count: args.count || 12,
          cursor: args.cursor || "",
          category: args.category || "",
          license: args.license || "",
          tags: args.tags || "",
          animated: !!args.animated,
          staffpicked: !!args.staffpicked,
          rigged:
            typeof args.rigged === "boolean" ? args.rigged : null,
        });
        if (result.error) {
          return text({ error: result.error, status: result.status });
        }
        return text({
          count: result.results.length,
          next: result.next || null,
          rigged: result.rigged,
          results: compactSearch(result.results),
        });
      }
    );

    server.registerTool(
      "get_model",
      {
        title: "Get model details + rig info + formats",
        description:
          "Get full details for a Sketchfab model by uid: author, license, geometry stats, tags, viewer/embed URLs, rig info (isRigged, morph targets, animations) and the available download formats with sizes.",
        inputSchema: z.object({
          uid: z.string().describe("Model uid, e.g. from search_free_models"),
        }),
      },
      async ({ uid }) => {
        const [info, dl, rig] = await Promise.all([
          api(`/models/${uid}`),
          api(`/models/${uid}/download`),
          internalMeta(uid),
        ]);
        if (!info.ok) {
          return text({
            error: info.data.detail || "model not found",
            status: info.status,
          });
        }
        const formats = [];
        if (dl.ok) {
          for (const f of ["glb", "gltf", "usdz", "source"]) {
            if (dl.data[f] && dl.data[f].url) {
              formats.push({ format: f, size: dl.data[f].size || null });
            }
          }
        }
        const m = slim(info.data);
        return text({
          uid: m.uid,
          name: m.name,
          author: m.user?.displayName || null,
          authorProfile: m.user?.profileUrl || null,
          downloadable: m.downloadable,
          license: m.license,
          views: m.viewCount,
          likes: m.likeCount,
          faces: m.faceCount,
          vertices: m.vertexCount,
          publishedAt: m.publishedAt,
          tags: m.tags,
          rig,
          thumb: m.thumbBig || m.thumb,
          viewUrl: m.viewerUrl,
          embedUrl: m.embedUrl,
          formats,
        });
      }
    );

    server.registerTool(
      "get_download_url",
      {
        title: "Get a model download URL",
        description:
          "Get a short-lived signed download URL for a free downloadable Sketchfab model. Returns the URL, file size and suggested filename. Only works for models where downloadable = true.",
        inputSchema: z.object({
          uid: z.string().describe("Model uid"),
          format: z
            .enum(["glb", "gltf", "usdz", "source"])
            .optional()
            .describe("Download format (default glb)"),
        }),
      },
      async ({ uid, format }) => {
        const fmt = format || "glb";
        const [dl, info] = await Promise.all([
          api(`/models/${uid}/download`),
          api(`/models/${uid}`),
        ]);
        if (!dl.ok || !dl.data[fmt] || !dl.data[fmt].url) {
          return text({
            error: "download not available for this format",
            requested: fmt,
            available: dl.ok ? Object.keys(dl.data) : [],
            detail: dl.data.detail || null,
          });
        }
        const safe =
          (info.data?.name || "model")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 60) || "model";
        const ext = { glb: "glb", gltf: "zip", usdz: "usdz", source: "zip" }[fmt];
        return text({
          uid,
          format: fmt,
          size: dl.data[fmt].size || null,
          filename: `${safe}-${uid.slice(0, 8)}.${ext}`,
          url: dl.data[fmt].url,
          note: "Signed URL, expires in ~1 hour. Respect the model license.",
        });
      }
    );
  },
  {
    serverInfo: { name: "sketchfab-free", version: "1.0.0" },
  }
);

export { handler as GET, handler as POST };
