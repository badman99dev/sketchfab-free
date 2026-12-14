export const API = "https://api.sketchfab.com/v3";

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
