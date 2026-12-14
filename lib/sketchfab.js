export const API = "https://api.sketchfab.com/v3";
export const INTERNAL = "https://sketchfab.com/i";

const TOKEN = process.env.SKETCHFAB_TOKEN || "";

export async function api(path, params) {
  const url = new URL(API + path);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    }
  }
  const headers = { "User-Agent": "sketchfab-free/1.0" };
  if (TOKEN) headers.Authorization = "Token " + TOKEN;
  const r = await fetch(url.toString(), { headers });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

export async function internalMeta(uid) {
  try {
    const r = await fetch(`${INTERNAL}/models/${uid}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        Accept: "application/json",
      },
    });
    if (!r.ok) return null;
    const d = await r.json();
    const m = d?.metadata;
    if (!m) return null;
    return {
      isRigged: typeof m.isRigged === "boolean" ? m.isRigged : null,
      morph: m.morph ?? null,
      animation: m.animation ?? null,
      uvMapped: m.uvMapped ?? null,
      vertexColor: m.hasVertexColor ?? null,
      pbrType: m.pbrType ?? null,
    };
  } catch {
    return null;
  }
}

export function pickThumb(model, target = 720) {
  const imgs = model?.thumbnails?.images || [];
  if (!imgs.length) return null;
  let best = imgs[0];
  let diff = Infinity;
  for (const i of imgs) {
    const d = Math.abs((i.width || 0) - target);
    if (d < diff) {
      diff = d;
      best = i;
    }
  }
  return best.url;
}

export function slim(m) {
  return {
    uid: m.uid,
    name: m.name,
    thumb: pickThumb(m, 720),
    thumbBig: pickThumb(m, 1920),
    viewCount: m.viewCount,
    likeCount: m.likeCount,
    downloadable: !!m.isDownloadable,
    animated: (m.animationCount || 0) > 0,
    faceCount: m.faceCount,
    vertexCount: m.vertexCount,
    publishedAt: m.publishedAt,
    user: m.user
      ? {
          username: m.user.username,
          displayName: m.user.displayName,
          profileUrl: m.user.profileUrl,
        }
      : null,
    license: m.license
      ? { label: m.license.label, slug: m.license.slug, url: m.license.url }
      : null,
    viewerUrl: m.viewerUrl || `https://sketchfab.com/3d-models/${m.uid}`,
    embedUrl: `https://sketchfab.com/models/${m.uid}/embed`,
    tags: (m.tags || []).slice(0, 20).map((t) => t.name),
  };
}

const MAX_PAGES = 3;

export async function searchModels(opts = {}) {
  const {
    q = "",
    cursor = "",
    sort = "-likeCount",
    count = 24,
    category = "",
    tags = "",
    license = "",
    animated = false,
    staffpicked = false,
    user = "",
    rigged = null,
  } = opts;

  const baseParams = {
    type: "models",
    q,
    downloadable: "true",
    sort_by: sort,
    categories: category,
    tags,
    license,
    user,
  };
  if (animated) baseParams.animated = "true";
  if (staffpicked) baseParams.staffpicked = "true";

  if (rigged === null || rigged === undefined) {
    const { ok, status, data } = await api("/search", {
      ...baseParams,
      count,
      cursor,
    });
    if (!ok) return { error: data.detail || "search failed", status };
    return {
      results: (data.results || []).map(slim),
      next: data.cursors?.next || null,
      previous: data.cursors?.previous || null,
      rigged: null,
    };
  }

  const target = Math.min(parseInt(count, 10) || 24, 24);
  const collected = [];
  let cur = cursor;
  let next = null;
  let pages = 0;

  while (collected.length < target && pages < MAX_PAGES) {
    const { ok, data } = await api("/search", {
      ...baseParams,
      count: "24",
      cursor: cur,
    });
    if (!ok) {
      if (pages === 0) return { results: [], next: null, rigged };
      break;
    }
    const enriched = await Promise.all(
      (data.results || []).map(async (r) => {
        const meta = await internalMeta(r.uid);
        return {
          ...slim(r),
          isRigged: meta ? meta.isRigged : null,
          morph: meta ? meta.morph : null,
        };
      })
    );
    for (const m of enriched) {
      if (rigged ? m.isRigged === true : m.isRigged === false) collected.push(m);
    }
    next = data.cursors?.next || null;
    cur = next;
    pages++;
    if (!next) break;
  }

  return { results: collected.slice(0, target), next, previous: null, rigged };
}
