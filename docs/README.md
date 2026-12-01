# Project page: Platonic Representations in the Human Brain

Static project page (HTML + CSS + vanilla JS, no build step) for the NeurIPS 2026 paper.

```
index.html              page
assets/css/style.css    styles (poster palette)
assets/js/data.js       results from the paper (tables and heatmaps)
assets/js/main.js       interactive parts: alignment demo, retrieval explorer, charts
assets/img/             figures (rendered from the poster figures) and retrieval examples
```

## Before publishing (TODO)

- [x] Header links (Paper, arXiv, OpenReview, Code), author pages and affiliations.
- [ ] BibTeX: update when the proceedings entry is final.
- [ ] Optional: add the poster PDF as `assets/poster.pdf` and a Poster button pointing to it.

## Preview locally

```bash
cd docs && python3 -m http.server 8765
```

Then open http://127.0.0.1:8765.

## Deploy on GitHub Pages

1. Create a public repository (e.g. `platonic-brain`) and push this folder as its root (or keep it in `docs/` of the code repository).
2. Repository → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. With the files in `docs/`, choose folder `/docs` instead of root. The page is served at `https://<user>.github.io/<repo>/`. Use that URL for the poster QR.

`.nojekyll` is included so GitHub serves the files as they are.
