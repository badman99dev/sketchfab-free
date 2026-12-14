import { api, slim, internalMeta } from "../../lib/sketchfab";

export default async function handler(req, res) {
  const { uid } = req.query;
  if (!uid) {
    res.status(400).json({ error: "uid required" });
    return;
  }

  const [info, dl, rig] = await Promise.all([
    api(`/models/${uid}`),
    api(`/models/${uid}/download`),
    internalMeta(uid),
  ]);

  if (!info.ok) {
    res.status(info.status).json({ error: info.data.detail || "model not found" });
    return;
  }

  const formats = [];
  if (dl.ok) {
    for (const f of ["glb", "gltf", "usdz", "source"]) {
      if (dl.data[f] && dl.data[f].url) {
        formats.push({ format: f, size: dl.data[f].size || null });
      }
    }
  }

  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=600");
  res.status(200).json({ ...slim(info.data), formats, rig });
}
