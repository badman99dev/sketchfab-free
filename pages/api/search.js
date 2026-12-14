import { searchModels } from "../../lib/sketchfab";

export default async function handler(req, res) {
  const { rigged = "" } = req.query;
  const wantRigged =
    rigged === "1" ? true : rigged === "0" ? false : null;

  const result = await searchModels({
    q: req.query.q || "",
    cursor: req.query.cursor || "",
    sort: req.query.sort || "-likeCount",
    count: req.query.count || 24,
    category: req.query.category || "",
    tags: req.query.tags || "",
    license: req.query.license || "",
    animated: req.query.animated === "1",
    staffpicked: req.query.staffpicked === "1",
    user: req.query.user || "",
    rigged: wantRigged,
  });

  if (result.error) {
    res.status(result.status || 500).json({ error: result.error });
    return;
  }

  res.setHeader(
    "Cache-Control",
    wantRigged === null
      ? "s-maxage=60, stale-while-revalidate=300"
      : "s-maxage=120, stale-while-revalidate=600"
  );
  res.status(200).json(result);
}
