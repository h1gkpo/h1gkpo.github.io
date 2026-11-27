# notes — static security-writeups blog

A tiny, dependency-free static blog. Posts are plain Markdown files rendered in
the browser with syntax-highlighted, copy-able code blocks. No build step.

## Structure

```
.
├── index.html          # home page — lists all posts
├── post.html           # renders a single post (post.html?p=<slug>)
├── assets/
│   ├── style.css       # theme
│   └── app.js          # Markdown rendering + copy buttons
├── posts/
│   ├── index.json      # list of posts (title, date, tags, summary)
│   └── cascade.md      # a post (Markdown)
├── images/             # screenshots referenced by posts
└── .nojekyll           # tell GitHub Pages to serve files as-is
```

## Add a new post

1. Drop a Markdown file in `posts/`, e.g. `posts/my-box.md`.
2. Add an entry to the **top** of `posts` in `posts/index.json`:

   ```json
   {
     "slug": "my-box",
     "title": "HTB My Box — Walkthrough",
     "date": "2026-12-01",
     "tags": ["HTB", "Linux"],
     "summary": "One-line description shown on the home page."
   }
   ```

   `slug` must match the filename (`my-box` → `posts/my-box.md`).
3. Put any screenshots in `images/`. Obsidian embeds like `![[shot.png]]`
   are supported — they map to `images/shot.png`. Missing images show a tidy
   placeholder instead of a broken icon.

## Preview locally

Open it through a local server (not `file://`, or the `fetch()` calls are blocked):

```bash
python -m http.server 8000   # then visit http://localhost:8000
```

## Deploy to GitHub Pages

```bash
git init -b main
git add .
git commit -m "Initial blog"
gh repo create notes --public --source=. --push        # or <username>.github.io
gh api -X POST repos/{owner}/notes/pages -f "source[branch]=main" -f "source[path]=/"
```

Then the site is at `https://<username>.github.io/notes/`. Every push to `main`
redeploys it.
