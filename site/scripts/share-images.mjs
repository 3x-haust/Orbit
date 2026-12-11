import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

const site = resolve(import.meta.dirname, "..");
const repo = resolve(site, "..");
const { chromium } = createRequire(resolve(site, "../../axolotl/package.json"))("playwright-core");

const TILT = (-0.38 * 180) / Math.PI;
const A = 376;
const B = 116;
const pt = (t) => `${(A * Math.cos(t)).toFixed(1)} ${(B * Math.sin(t)).toFixed(1)}`;
const FRONT = `M ${pt(0)} A ${A} ${B} 0 0 1 ${pt(Math.PI)}`;
const CUT = `M ${pt(0.06 * 2 * Math.PI)} A ${A} ${B} 0 0 1 ${pt(0.44 * 2 * Math.PI)}`;
const DOT = [271.3, 687.4];

const mark = (color, dot) => `
  <defs>
    <mask id="r" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><circle cx="512" cy="512" r="271"/><circle cx="${DOT[0]}" cy="${DOT[1]}" r="76"/></mask>
    <mask id="p" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><g transform="translate(512 512) rotate(${TILT})"><path d="${CUT}" fill="none" stroke="#000" stroke-width="98"/></g><circle cx="${DOT[0]}" cy="${DOT[1]}" r="76"/></mask>
    <mask id="d" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><circle cx="${DOT[0]}" cy="${DOT[1]}" r="76"/></mask>
  </defs>
  <g fill="none" stroke="${color}" stroke-width="46">
    <g mask="url(#r)"><ellipse cx="512" cy="512" rx="${A}" ry="${B}" transform="rotate(${TILT} 512 512)"/></g>
    <g mask="url(#d)"><g transform="translate(512 512) rotate(${TILT})"><path d="${FRONT}"/></g></g>
  </g>
  <circle cx="512" cy="512" r="245" fill="${color}" mask="url(#p)"/>
  <circle cx="${DOT[0]}" cy="${DOT[1]}" r="46" fill="${dot}"/>`;

const appIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1d20"/><stop offset="1" stop-color="#050506"/></linearGradient></defs><rect x="8" y="8" width="1008" height="1008" rx="228" fill="url(#bg)"/><rect x="8.5" y="8.5" width="1007" height="1007" rx="227.5" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/><g transform="translate(92 92) scale(.82)">${mark("#fff", "#ff6629")}</g></svg>\n`;
writeFileSync(join(site, "public/icon.svg"), appIcon);

const svgData = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
const icon = svgData(appIcon);
const webpData = (p) => `data:image/webp;base64,${readFileSync(p).toString("base64")}`;
const font = `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Apple SD Gothic Neo", "Pretendard", system-ui, sans-serif`;
const mono = `ui-monospace, "SF Mono", Menlo, monospace`;
const base = `*{margin:0;box-sizing:border-box}html,body{width:100%;height:100%}body{font-family:${font};-webkit-font-smoothing:antialiased}`;

const orbits = [300, 430, 560, 700]
  .map((r, i) => `<ellipse rx="${r}" ry="${r * 0.92}" fill="none" stroke="rgba(255,255,255,${i === 2 ? 0.16 : 0.08})" ${i === 2 ? 'stroke-dasharray="2 8"' : ""}/>`)
  .join("");

const jobs = [
  ["public/icon-32.png", 32, 32, `<body style="display:grid;place-items:center"><img src="${icon}" style="width:32px"></body>`],
  ["public/icon-180.png", 180, 180, `<body style="background:#0b0b0c;display:grid;place-items:center"><img src="${icon}" style="width:180px"></body>`],
  [
    "public/og/home.png",
    1200,
    630,
    `<body style="background:#0b0b0c;color:#fafafa;position:relative;overflow:hidden">
      <div style="position:absolute;inset:0;background:radial-gradient(50% 70% at 78% 50%, rgba(255,115,56,.18), transparent 70%)"></div>
      <svg width="1200" height="630" style="position:absolute;inset:0"><g transform="translate(860 315) rotate(-21.8)">${orbits}</g></svg>
      <img src="${webpData(join(site, "src/assets/home-ko.webp"))}" style="position:absolute;left:640px;top:110px;width:620px;border-radius:12px;box-shadow:0 40px 90px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.12)">
      <div style="position:absolute;left:76px;top:72px;bottom:72px;width:540px;display:flex;flex-direction:column;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:18px"><img src="${icon}" style="width:76px"><b style="font-size:40px;letter-spacing:-0.03em">Orbit</b></div>
        <div>
          <p style="font-size:62px;font-weight:760;letter-spacing:-0.045em;line-height:1.14">맥의 모든 유틸리티<br>앱을 한 번에</p>
          <p style="margin-top:22px;font:500 22px ${mono};color:#9c9ca3">macOS · 무료 · MIT</p>
        </div>
      </div>
    </body>`,
  ],
];

async function launch() {
  try {
    return await chromium.launch();
  } catch (e) {
    const cache = join(homedir(), "Library/Caches/ms-playwright");
    const app = "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
    const found = existsSync(cache) && readdirSync(cache).filter((d) => d.startsWith("chromium-")).sort().reverse().map((d) => join(cache, d, app)).find(existsSync);
    if (!found) throw e;
    return chromium.launch({ executablePath: found });
  }
}

const browser = await launch();
for (const [out, width, height, body] of jobs) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${base}</style></head>${body}</html>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(site, out), omitBackground: out.endsWith("-32.png") });
  await page.close();
}
await browser.close();

const work = mkdtempSync(join(tmpdir(), "orbit-card-"));
const crop = join(work, "card.png");
execFileSync("sips", ["-c", "1405", "2168", "--cropOffset", "0", "0", join(repo, "docs/assets/ko/screens/ring.png"), "--out", crop], { stdio: "ignore" });
execFileSync("sips", ["-Z", "2160", crop], { stdio: "ignore" });
for (const scheme of ["light", "dark"]) execFileSync("cwebp", ["-quiet", "-q", "82", crop, "-o", join(site, `public/card-${scheme}.webp`)]);
rmSync(work, { recursive: true, force: true });
console.log("wrote icons, share image and card shots");
