# Orbit web

The Orbit page at https://axolotl.zip/orbit. It is not a site of its own: the [axolotl](https://github.com/3x-haust/axolotl) site pulls this folder at build time and mounts it at `mount`.

## Contract

- `project.json`: name, mount path, colours, icons, the card on the company page, and the page's title, description and share image (ko, en).
- `src/index.tsx`: exports `routes`, a map from the path under the mount (`""` for the first page) to a React component.
- `public/`: files served at `/projects/orbit/` (icons, share image, card shots).
- Code imports shared pieces only from `@axolotl/kit`. React, styled-components and motion come from the axolotl site.
- Orbit's own design tokens are in `src/design.ts`: black, white and one orange, the same palette as the app.

## Working on it

Keep `Orbit` and `axolotl` side by side (`~/Personal/Orbit`, `~/Personal/axolotl`). `npm run dev` in axolotl links this folder, so edits here show up live at `/orbit`.

- Screenshots in `src/assets/` are the content pane of `docs/assets/screens` (English) and `docs/assets/ko/screens` (Korean): crop x 458–2140, y 0–1300, saved as webp.
- Headlines use Do Hyeon (OFL, `public/fonts/OFL.txt`), subset to the glyphs in `scripts/do-hyeon-text.txt`. After changing a headline, add its text there and run `uvx --from fonttools --with brotli pyftsubset DoHyeon-Regular.ttf --text-file=site/scripts/do-hyeon-text.txt --flavor=woff2 --output-file=site/public/fonts/do-hyeon.woff2` with the TTF from google/fonts `ofl/dohyeon/`.
- `node site/scripts/share-images.mjs [page url]`: redraws `public/icon.svg` and the PNG icons, then shoots `public/og/home.png` and the card shots from the running page (default `http://localhost:4190/orbit`).

A push to `main` that touches `site/` runs `.github/workflows/site.yml`. It writes this commit into axolotl's `projects.json`, and that commit deploys axolotl.zip.
