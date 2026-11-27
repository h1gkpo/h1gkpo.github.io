function fmtDate(iso) {
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
}

function slugify(s) {
  return s.toLowerCase().trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

/* ---------- Home page: list of writeups ---------- */
async function renderHome(targetId) {
  const el = document.getElementById(targetId);
  try {
    const res = await fetch("posts/index.json", { cache: "no-cache" });
    const data = await res.json();
    const posts = (data.posts || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!posts.length) { el.innerHTML = `<p class="loading">to</p>`; return; }
    el.innerHTML = `<ul class="postlist">` + posts.map(p => `
      <li>
        <div class="title"><a href="post.html?p=${encodeURIComponent(p.slug)}">${p.title}</a></div>
        <p class="summary">${p.summary || ""}</p>
        <div class="meta">${fmtDate(p.date)}</div>
      </li>`).join("") + `</ul>`;
  } catch (e) {
    el.innerHTML = `<p class="loading">Could not load writeups (${e.message})oops we fcked up<code>cuh</code></p>`;
  }
}

/* ---------- Convert Obsidian ![[file]] embeds to normal images ---------- */
function preprocess(md) {
  return md.replace(/!\[\[([^\]]+?)\]\]/g, (_, name) => {
    const file = name.trim();
    const alt = file.replace(/\.[a-z0-9]+$/i, "");
    return `![${alt}](images/${encodeURIComponent(file)})`;
  });
}

/* ---------- Post page ---------- */
async function renderPost(targetId, tocId) {
  const el = document.getElementById(targetId);
  const tocEl = tocId ? document.getElementById(tocId) : null;
  const slug = new URLSearchParams(location.search).get("p");
  try {
    const [idxRes, mdRes] = await Promise.all([
      fetch("posts/index.json", { cache: "no-cache" }),
      fetch(`posts/${slug}.md`, { cache: "no-cache" })
    ]);
    if (!mdRes.ok) throw new Error("writeup not found");
    const idx = (await idxRes.json()).posts || [];
    const meta = idx.find(p => p.slug === slug) || {};
    const md = await mdRes.text();

    if (meta.title) document.title = meta.title + " — notes";

    marked.setOptions({
      highlight: (code, lang) => {
        try {
          if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang }).value;
          return hljs.highlightAuto(code).value;
        } catch { return code; }
      },
      langPrefix: "hljs language-"
    });

    const metaBar = meta.date
      ? `<div class="article-meta">${fmtDate(meta.date)}</div>`
      : "";

    el.innerHTML = metaBar + marked.parse(preprocess(md));

    addHeadingAnchors(el);
    if (tocEl) buildToc(el, tocEl);
    addCopyButtons(el);
    handleMissingImages(el);

    if (location.hash) {
      const t = document.getElementById(location.hash.slice(1));
      if (t) t.scrollIntoView();
    }
  } catch (e) {
    el.innerHTML = `<p class="loading">Could not load this writeup (${e.message})we fck ed up<code>cuh</code></p>`;
    if (tocEl) tocEl.innerHTML = "";
  }
}

/* ---------- Give headings stable IDs + a hover anchor ---------- */
function addHeadingAnchors(root) {
  const seen = {};
  root.querySelectorAll("h2, h3, h4").forEach(h => {
    let id = slugify(h.textContent);
    if (seen[id] != null) id = id + "-" + (++seen[id]); else seen[id] = 0;
    h.id = id;
    const a = document.createElement("a");
    a.className = "anchor";
    a.href = "#" + id;
    a.textContent = "¶";
    a.setAttribute("aria-hidden", "true");
    h.appendChild(a);
  });
}

/* ---------- Build the left-hand contents list from the headings ---------- */
function buildToc(root, tocEl) {
  const heads = [...root.querySelectorAll("h2, h3")];
  let list = `<ul><li class="current"><a href="index.html">&larr; All writeups</a></li></ul>`;
  if (heads.length) {
    list += "<ul>" + heads.map(h => {
      const cls = h.tagName === "H3" ? ' class="sub"' : "";
      const text = h.textContent.replace(/¶$/, "");
      return `<li${cls}><a href="#${h.id}">${text}</a></li>`;
    }).join("") + "</ul>";
  }
  tocEl.innerHTML = `<h2>Contents</h2>` + list;
}

/* ---------- Copy buttons on code blocks ---------- */
function addCopyButtons(root) {
  root.querySelectorAll("pre").forEach(pre => {
    const btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = "copy";
    btn.addEventListener("click", async () => {
      const code = pre.querySelector("code");
      try {
        await navigator.clipboard.writeText(code ? code.innerText : pre.innerText);
        btn.textContent = "copied";
        btn.classList.add("copied");
        setTimeout(() => { btn.textContent = "copy"; btn.classList.remove("copied"); }, 1400);
      } catch {
        btn.textContent = "error";
        setTimeout(() => (btn.textContent = "copy"), 1400);
      }
    });
    pre.appendChild(btn);
  });
}

/* ---------- placeholder for screenshots that is not added ---------- */
function handleMissingImages(root) {
  root.querySelectorAll("img").forEach(img => {
    img.addEventListener("error", () => {
      const file = decodeURIComponent((img.getAttribute("src") || "").replace(/^images\//, ""));
      const ph = document.createElement("div");
      ph.className = "img-missing";
      ph.textContent = `[ screenshot yet to update ]`;
      img.replaceWith(ph);
    });
  });
}
