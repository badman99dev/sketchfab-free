import { useCallback, useEffect, useRef, useState } from "react";
import Head from "next/head";

const SORTS = [
  { v: "-likeCount", l: "Most liked" },
  { v: "-viewCount", l: "Most viewed" },
  { v: "-publishedAt", l: "Newest" },
  { v: "publishedAt", l: "Oldest" },
];

const LICENSES = [
  { v: "", l: "Any license" },
  { v: "cc0", l: "CC0 (Public domain)" },
  { v: "by", l: "CC BY" },
  { v: "by-sa", l: "CC BY-SA" },
  { v: "by-nc", l: "CC BY-NC" },
  { v: "by-nc-sa", l: "CC BY-NC-SA" },
  { v: "by-nd", l: "CC BY-ND" },
  { v: "by-nc-nd", l: "CC BY-NC-ND" },
];

const CATEGORIES = [
  { v: "", l: "All categories" },
  { v: "animals-pets", l: "Animals & Pets" },
  { v: "architecture", l: "Architecture" },
  { v: "art-abstract", l: "Art & Abstract" },
  { v: "cars-vehicles", l: "Cars & Vehicles" },
  { v: "characters-creatures", l: "Characters & Creatures" },
  { v: "cultural-heritage-history", l: "Cultural Heritage" },
  { v: "electronics-gadgets", l: "Electronics & Gadgets" },
  { v: "fashion-style", l: "Fashion & Style" },
  { v: "food-drink", l: "Food & Drink" },
  { v: "furniture-home", l: "Furniture & Home" },
  { v: "music", l: "Music" },
  { v: "nature-plants", l: "Nature & Plants" },
  { v: "news-politics", l: "News & Politics" },
  { v: "people", l: "People" },
  { v: "places-travel", l: "Places & Travel" },
  { v: "science-technology", l: "Science & Technology" },
  { v: "sports-fitness", l: "Sports & Fitness" },
  { v: "weapons-military", l: "Weapons & Military" },
];

const FMT_LABEL = { glb: "GLB", gltf: "glTF", usdz: "USDZ", source: "Source" };

function fmtBytes(n) {
  if (!n && n !== 0) return "";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)}${u[i]}`;
}

function fmtNum(n) {
  if (!n) return "0";
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k";
  return String(n);
}

export default function Home() {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("-likeCount");
  const [category, setCategory] = useState("");
  const [license, setLicense] = useState("");
  const [animated, setAnimated] = useState(false);
  const [staffpicked, setStaffpicked] = useState(false);
  const [rig, setRig] = useState("");

  const [results, setResults] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [format, setFormat] = useState("glb");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }, []);

  const buildParams = useCallback(
    (cursor) => {
      const p = new URLSearchParams();
      p.set("q", q);
      p.set("sort", sort);
      p.set("count", "24");
      if (category) p.set("category", category);
      if (license) p.set("license", license);
      if (animated) p.set("animated", "1");
      if (staffpicked) p.set("staffpicked", "1");
      if (rig) p.set("rigged", rig);
      if (cursor) p.set("cursor", cursor);
      return p.toString();
    },
    [q, sort, category, license, animated, staffpicked, rig]
  );

  const runSearch = useCallback(
    async (cursor) => {
      setLoading(true);
      if (!cursor) {
        setResults([]);
        setNext(null);
      }
      try {
        const r = await fetch(`/api/search?${buildParams(cursor)}`);
        const d = await r.json();
        if (d.error) {
          showToast("Search error: " + d.error);
        } else {
          setResults((prev) => (cursor ? [...prev, ...d.results] : d.results));
          setNext(d.next);
        }
      } catch (e) {
        showToast("Network error");
      } finally {
        setLoading(false);
        setSearched(true);
      }
    },
    [buildParams, showToast]
  );

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openModel = useCallback(async (m) => {
    setActive(m);
    setDetail(null);
    setDetailLoading(true);
    setFormat("glb");
    try {
      const r = await fetch(`/api/model?uid=${m.uid}`);
      const d = await r.json();
      setDetail(d);
      if (d.formats && d.formats.length) {
        const pref = ["glb", "gltf", "usdz", "source"].find((f) =>
          d.formats.some((x) => x.format === f)
        );
        if (pref) setFormat(pref);
      }
    } catch (e) {
      showToast("Failed to load model");
    } finally {
      setDetailLoading(false);
    }
  }, [showToast]);

  const download = useCallback(
    async (uid) => {
      setBusy(true);
      showToast("Preparing download…");
      try {
        const r = await fetch(`/api/download?uid=${uid}&format=${format}`);
        const d = await r.json();
        if (d.error) {
          showToast("Download failed: " + d.error);
          return;
        }
        const a = document.createElement("a");
        a.href = d.url;
        a.download = d.filename || "model";
        a.target = "_blank";
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast(`Starting download (${FMT_LABEL[format]})…`);
      } catch (e) {
        showToast("Download error");
      } finally {
        setBusy(false);
      }
    },
    [format, showToast]
  );

  const submit = (e) => {
    e.preventDefault();
    runSearch();
  };

  return (
    <>
      <Head>
        <title>Sketchfab Free — search & download free 3D models</title>
        <meta
          name="description"
          content="Search, preview and download free downloadable 3D models from Sketchfab. Free API."
        />
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%93%A6%3C/text%3E%3C/svg%3E"
        />
      </Head>

      <div className="wrap">
        <header className="top">
          <div className="brand">
            <div className="logo">📦</div>
            <div>
              Sketchfab&nbsp;<span className="free">Free</span>
            </div>
          </div>
        </header>
        <p className="tagline">
          Search, preview in 3D and download <b>free downloadable</b> models from
          Sketchfab. Open API at <code>/api</code>.
        </p>

        <form className="searchbar" onSubmit={submit}>
          <div className="search-input-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              className="search"
              placeholder="Search free 3D models — dragon, chair, car…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button className="btn" type="submit" disabled={loading}>
            {loading && !searched ? "…" : "Search"}
          </button>
        </form>

        <div className="filters">
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.v} value={s.v}>
                {s.l}
              </option>
            ))}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.v} value={c.v}>
                {c.l}
              </option>
            ))}
          </select>
          <select value={license} onChange={(e) => setLicense(e.target.value)}>
            {LICENSES.map((l) => (
              <option key={l.v} value={l.v}>
                {l.l}
              </option>
            ))}
          </select>
          <div
            className={"chip" + (animated ? " active" : "")}
            onClick={() => setAnimated((v) => !v)}
          >
            Animated
          </div>
          <div
            className={"chip" + (staffpicked ? " active" : "")}
            onClick={() => setStaffpicked((v) => !v)}
          >
            Staff picked
          </div>
          <select value={rig} onChange={(e) => setRig(e.target.value)}>
            <option value="">Rig: any</option>
            <option value="1">🦴 Rigged only</option>
            <option value="0">Not rigged</option>
          </select>
          <button
            className="chip"
            type="button"
            onClick={() => runSearch()}
            disabled={loading}
          >
            Apply
          </button>
        </div>

        {searched && (
          <div className="status">
            {loading && results.length === 0
              ? "Searching…"
              : `${results.length} free models`}
          </div>
        )}

        <div className="grid">
          {loading && results.length === 0
            ? Array.from({ length: 8 }).map((_, i) => (
                <div className="skeleton" key={i} />
              ))
            : results.map((m) => (
                <div className="card" key={m.uid}>
                  <div className="thumb" onClick={() => openModel(m)}>
                    <img loading="lazy" src={m.thumb} alt={m.name} />
                    <div className="badge dl">⬇ Downloadable</div>
                    {m.isRigged === true && (
                      <div className="badge rig">🦴 Rigged</div>
                    )}
                    {typeof m.morph === "number" && m.morph > 0 && (
                      <div className="badge morph">💠 {m.morph} morphs</div>
                    )}
                    <div className="play">
                      <span>▶ View in 3D</span>
                    </div>
                  </div>
                  <div className="card-body">
                    <div className="title" title={m.name}>
                      {m.name}
                    </div>
                    <div className="author">
                      by {m.user?.displayName || "unknown"}
                    </div>
                    <div className="stats">
                      <span>👁 {fmtNum(m.viewCount)}</span>
                      <span>♥ {fmtNum(m.likeCount)}</span>
                      {m.faceCount ? <span>{fmtNum(m.faceCount)} tris</span> : null}
                    </div>
                    <div className="card-actions">
                      <button className="act" onClick={() => openModel(m)}>
                        View
                      </button>
                      <button
                        className="act primary"
                        onClick={() => {
                          openModel(m).then(() => setFormat("glb"));
                        }}
                      >
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              ))}
        </div>

        {searched && !loading && results.length === 0 && (
          <div className="empty">No free models found. Try another search 🌱</div>
        )}

        {next && (
          <div className="loadmore">
            <button onClick={() => runSearch(next)} disabled={loading}>
              {loading ? "Loading…" : "Load more"}
            </button>
          </div>
        )}

        <footer className="foot">
          Data from the <a href="https://sketchfab.com" target="_blank" rel="noreferrer">Sketchfab</a> public API.
          Only models marked <b>downloadable</b> are shown. Respect each model's license.
        </footer>
      </div>

      {active && (
        <div className="modal" onClick={() => setActive(null)}>
          <div className="modal-inner" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{active.name}</h3>
              <button className="close" onClick={() => setActive(null)}>
                ×
              </button>
            </div>
            <iframe
              className="viewer"
              title={active.name}
              src={`${active.embedUrl}?autospin=0.2&autostart=1&ui_theme=dark&ui_infos=0&ui_stop=0&ui_watermark_link=0`}
              allow="autoplay; fullscreen; xr-spatial-tracking"
              allowFullScreen
            />
            <div className="modal-foot">
              <div className="fmt">
                {(detail?.formats || [{ format: "glb" }]).map((f) => (
                  <button
                    key={f.format}
                    className={format === f.format ? "active" : ""}
                    onClick={() => setFormat(f.format)}
                  >
                    {FMT_LABEL[f.format] || f.format}
                    {f.size ? ` · ${fmtBytes(f.size)}` : ""}
                  </button>
                ))}
              </div>
              <div className="spacer" />
              <div className="meta">
                {detail?.license?.label ? detail.license.label : ""}
                {detail?.user?.displayName ? " · by " + detail.user.displayName : ""}
                {detail?.rig && typeof detail.rig.isRigged === "boolean"
                  ? detail.rig.isRigged
                    ? " · 🦴 Rigged"
                    : " · No rig"
                  : ""}
                {detail?.rig && detail.rig.morph > 0
                  ? ` · 💠 ${detail.rig.morph} morphs`
                  : ""}
              </div>
              <button
                className="btn"
                disabled={busy || detailLoading}
                onClick={() => download(active.uid)}
              >
                ⬇ Download {FMT_LABEL[format]}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
