# Project cover sources

Each project cover in `public/projects/` is rendered from one of these HTML files at 1440×900.
They share `kit.css` (one window style), so the set stays uniform.

Covers are rendered on a **transparent** background: the site draws the backdrop behind them
(`.cover` in `src/index.css`), so they match the light and dark themes.

The `raw/` screenshots they reference are not committed; put them in `covers-src/raw/` as PNGs
(`sakay.png`, `dalo.png`, `jinx.png` at 1180×614, `ilabcict.png` at 1180×608, `clipshelf.png` at
560×780) to re-render. Fogbound, Mousey and TangerineClone are drawn entirely in HTML.

To render one (from this folder):

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --default-background-color=00000000 --allow-file-access-from-files --virtual-time-budget=3000 \
  --window-size=1440,900 --screenshot=sakay.png "file://$PWD/c-sakay.html"
```

Then convert the PNG to WebP (keeping transparency) and save it as `public/projects/<name>.webp`.
