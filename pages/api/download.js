import { api } from "../../lib/sketchfab";

const EXTS = { glb: "glb", gltf: "zip", usdz: "usdz", source: "zip" };

function safeName(name) {
  return (
    (name || "model")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "model"
  );
}

export default async function handler(req, res) {
  const { uid, format = "glb", direct = "" } = req.query;
  if (!uid) {
    res.status(400).json({ error: "uid required" });
    return;
  }
  if (!EXTS[format]) {
    res
      .status(400)
      .json({ error: "unsupported format", allowed: Object.keys(EXTS) });
    return;
  }

  const [dl, info] = await Promise.all([
    api(`/models/${uid}/download`),
    api(`/models/${uid}`),
  ]);

  if (!dl.ok || !dl.data[format] || !dl.data[format].url) {
    res.status(dl.status === 200 ? 404 : dl.status).json({
      error: "download not available for this format",
      detail: dl.data.detail || null,
    });
    return;
  }

  const url = dl.data[format].url;
  const filename = `${safeName(info.data?.name)}-${uid.slice(0, 8)}.${EXTS[format]}`;

  if (direct === "1") {
    res.writeHead(302, { Location: url });
    res.end();
    return;
  }

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    url,
    size: dl.data[format].size || null,
    format,
    filename,
  });
}
