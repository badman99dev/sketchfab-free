import { api, slim } from "../../lib/sketchfab";

export default async function handler(req, res) {
  const {
    q = "",
    cursor = "",
    sort = "-likeCount",
    count = "24",
    category = "",
    tags = "",
    license = "",
    animated = "",
    staffpicked = "",
    user = "",
  } = req.query;

  const params = {
    type: "models",
    q,
    count,
    downloadable: "true",
    sort_by: sort,
    cursor,
    categories: category,
    tags,
    license,
    user,
  };
  if (animated === "1") params.animated = "true";
  if (staffpicked === "1") params.staffpicked = "true";

  const { ok, status, data } = await api("/search", params);
  if (!ok) {
    res.status(status).json({ error: data.detail || "search failed", raw: data });
    return;
  }

  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
  res.status(200).json({
    results: (data.results || []).map(slim),
    next: data.cursors?.next || null,
    previous: data.cursors?.previous || null,
  });
}
