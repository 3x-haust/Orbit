import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import styled, { createGlobalStyle, useTheme } from "styled-components";

import { ease, fonts, Link, motionPresets, SiteFooter, usePrefs } from "@axolotl/kit";

import { DOWNLOAD, FILM, GITHUB, features, groups, keys, permissions, ringSlots } from "./copy";
import { orbit, orbitCss } from "./design";
import { Icon } from "./icons";
import { OrbitMark, Wordmark } from "./mark";
import { Ring } from "./Ring";
import { shots } from "./shots";

export function OrbitHome() {
  const scheme = useTheme().scheme;
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const L = <T,>(ko: T, en: T) => (lang === "ko" ? ko : en);
  const other = lang === "ko" ? "en" : "ko";
  const [tab, setTab] = useState(0);
  const feature = features[tab];

  return (
    <Root data-scheme={scheme} data-lang={lang}>
      <PageStyle $scheme={scheme} $lang={lang} />
      <a className="skip" href="#main">
        {L("본문 바로가기", "Skip to content")}
      </a>

      <header className="top">
        <div className="top-in">
          <Link className="brand" href="/orbit" aria-label="Orbit">
            <Wordmark />
          </Link>
          <nav className="nav" aria-label={L("사이트", "Site")}>
            <a className="nav-hide" href="#features">
              {L("기능", "Features")}
            </a>
            <a className="nav-hide" href="#install">
              {L("설치", "Install")}
            </a>
            <a className="nav-hide" href={GITHUB}>
              GitHub
            </a>
            <button type="button" className="lang" lang={other} onClick={() => setLang(other)}>
              {lang === "ko" ? "EN" : "한국어"}
            </button>
            <a className="btn btn-ink btn-sm" href={DOWNLOAD} data-track="orbit_download">
              {L("다운로드", "Download")}
            </a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="hero">
          <Orbits />
          <div className="hero-copy">
            <motion.p className="tag" {...motionPresets.enter(0)}>
              <span className="tag-dot" />
              {L("무료 · 오픈소스 · macOS 15 이상", "Free · Open source · macOS 15+")}
            </motion.p>
            <motion.h1 {...motionPresets.enter(1)}>
              {L(
                <>
                  메뉴 막대,
                  <br />
                  이제 안 붐벼요.
                </>,
                <>
                  Your menu bar,
                  <br />
                  finally quiet.
                </>,
              )}
            </motion.h1>
            <motion.p className="lede" {...motionPresets.enter(2)}>
              {L(
                <>
                  Orbit은 캡처, 클립보드, 창 정리, 번역을 앱 하나에 모은 무료 맥 앱이에요. <b>⌃⌥Space</b>를 누르면 포인터 옆에 링이 열리고, 칸 하나만 고르면 끝나요.
                </>,
                <>
                  Orbit is a free Mac app that puts capture, clipboard, window snapping and translation in one place. Press <b>⌃⌥Space</b>, a ring opens at your pointer, and you pick a slot.
                </>,
              )}
            </motion.p>
            <motion.div className="cta" {...motionPresets.enter(3)}>
              <a className="btn btn-brand btn-lg" href={DOWNLOAD} data-track="orbit_download">
                <Icon name="download" className="btn-ico" />
                {L("Mac용 다운로드", "Download for Mac")}
              </a>
              <a className="btn btn-lg" href={GITHUB}>
                <Icon name="github" className="btn-ico" />
                {L("소스 코드", "Source code")}
              </a>
            </motion.div>
            <motion.p className="meta" {...motionPresets.enter(4)}>
              {L("macOS 15 Sequoia 이상에서 돌아가요. Apple silicon, Intel 둘 다 돼요.", "Runs on macOS 15 Sequoia or later, on Apple silicon or Intel.")}
            </motion.p>
          </div>
          <motion.div className="hero-ring" initial={{ opacity: 0, scale: 0.94, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1.1, delay: 0.15, ease }}>
            <Ring lang={lang} slots={ringSlots.map((s) => ({ icon: s.icon, keys: s.keys, label: L(...s.label) }))} />
            <p className="ring-hint">{L("칸을 가리키거나 눌러 보세요.", "Point at a slot, or tap one.")}</p>
          </motion.div>
        </section>

        <section className="window">
          <motion.div className="window-head" {...motionPresets.rise}>
            <h2>
              {L(
                <>
                  따로 깔던 앱들이 여기 다 있어요.
                  <br />
                  <span className="dim">캡처도, 클립보드도, 창 정리도요.</span>
                </>,
                <>
                  The little apps you installed one by one.
                  <br />
                  <span className="dim">Capture, clipboard, windows, all in here.</span>
                </>,
              )}
            </h2>
          </motion.div>
          <motion.figure className="window-shot" {...motionPresets.rise}>
            <img src={shots.home[lang]} width={1500} height={1313} alt={L("Orbit 홈 화면", "The Orbit home screen")} loading="lazy" />
          </motion.figure>
        </section>

        <section className="keys" aria-labelledby="keys-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="eyebrow">{L("단축키", "Shortcuts")}</p>
            <h2 id="keys-h">{L("손이 먼저 기억해요.", "Your hands learn it first.")}</h2>
          </motion.div>
          <ul className="key-list">
            {keys.map((k, i) => (
              <motion.li key={k.title[1]} {...motionPresets.item(i)}>
                <span className="caps" aria-label={k.keys.join(" ")}>
                  {k.keys.map((c, j) => (
                    <kbd key={j} data-wide={c.length > 1 || undefined}>
                      {c}
                    </kbd>
                  ))}
                </span>
                <div>
                  <h3>{L(...k.title)}</h3>
                  <p>{L(...k.body)}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="features" id="features" aria-labelledby="features-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="eyebrow">{L("기능", "Features")}</p>
            <h2 id="features-h">{L("일마다 앱을 따로 찾지 않아도 돼요.", "No separate app for every small job.")}</h2>
          </motion.div>
          <div className="gallery">
            <div className="tabs" role="tablist" aria-label={L("기능", "Features")}>
              {features.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  id={`tab-${f.id}`}
                  aria-selected={i === tab}
                  aria-controls="feature-panel"
                  className="tab"
                  onClick={() => setTab(i)}
                >
                  <span className="tab-title">{L(...f.title)}</span>
                  <AnimatePresence initial={false}>
                    {i === tab && (
                      <motion.span
                        className="tab-body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease }}
                      >
                        <span>{L(...f.body)}</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              ))}
            </div>
            <div className="stage" id="feature-panel" role="tabpanel" aria-labelledby={`tab-${feature.id}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.img
                  key={feature.id + lang}
                  src={shots[feature.id as keyof typeof shots][lang]}
                  width={1500}
                  height={1313}
                  alt={L(`Orbit ${feature.title[0]} 화면`, `The Orbit ${feature.title[1]} page`)}
                  initial={{ opacity: 0, y: 14, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99 }}
                  transition={{ duration: 0.5, ease }}
                />
              </AnimatePresence>
            </div>
          </div>
        </section>

        <section className="all" aria-labelledby="all-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="eyebrow">{L("전부", "Everything")}</p>
            <h2 id="all-h">{L("이것도 다 들어 있어요.", "And all of this is in there, too.")}</h2>
          </motion.div>
          <div className="cols">
            {groups.map((g, gi) => (
              <motion.div className="col" key={g.title[1]} {...motionPresets.item(gi)}>
                <h3>{L(...g.title)}</h3>
                <ul>
                  {g.items.map(([name, line]) => (
                    <li key={name[1]}>
                      <b>{L(...name)}</b>
                      <span>{L(...line)}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        <motion.section className="quiet" aria-labelledby="quiet-h" {...motionPresets.rise}>
          <div className="quiet-in">
            <OrbitMark className="quiet-mark" />
            <h2 id="quiet-h">
              {L(
                <>
                  계정도, 서버도,
                  <br />
                  분석도 없어요.
                </>,
                <>
                  No account. No server.
                  <br />
                  No telemetry.
                </>,
              )}
            </h2>
            <ul className="facts">
              <li>
                <b>{L("데이터는 이 맥에만 있어요.", "Your data stays on this Mac.")}</b>
                <span>
                  {L(
                    "인터넷은 내가 고른 번역·맞춤법 엔진과 업데이트 확인에만 써요.",
                    "It goes online only for the translation and spelling engines you pick, and to check for updates.",
                  )}
                </span>
              </li>
              <li>
                <b>{L("맥 앱답게 가벼워요.", "Light, because it is native.")}</b>
                <span>{L("SwiftUI와 AppKit으로 만들었어요. Electron은 안 써요.", "Built with SwiftUI and AppKit. No Electron.")}</span>
              </li>
              <li>
                <b>{L("라이트·다크 모드를 따라가요.", "It follows light and dark mode.")}</b>
                <span>{L("검정과 흰색에 오렌지만 조금 써요. 원하면 시스템 강조 색으로 바꿔요.", "Black and white with a little orange, or your system accent if you prefer.")}</span>
              </li>
            </ul>
          </div>
        </motion.section>

        <section className="install" id="install" aria-labelledby="install-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="eyebrow">{L("설치", "Install")}</p>
            <h2 id="install-h">{L("받아서 끌어다 놓으면 끝나요.", "Download it, drag it, done.")}</h2>
          </motion.div>
          <div className="install-grid">
            <ol className="steps">
              {[
                L(
                  <>
                    <a href={DOWNLOAD}>릴리즈 페이지</a>에서 <code>Orbit-&lt;버전&gt;.dmg</code>를 받아요.
                  </>,
                  <>
                    Get <code>Orbit-&lt;version&gt;.dmg</code> from the <a href={DOWNLOAD}>releases page</a>.
                  </>,
                ),
                L(<>열어서 Orbit을 응용 프로그램 폴더로 끌어다 놓아요.</>, <>Open it and drag Orbit into Applications.</>),
                L(<>Orbit을 켜면 메뉴 막대에 들어가고, 필요한 권한을 하나씩 안내해요.</>, <>Launch it. Orbit moves into the menu bar and walks you through each permission.</>),
              ].map((s, i) => (
                <motion.li key={i} {...motionPresets.item(i)}>
                  <span className="num">{i + 1}</span>
                  <p>{s}</p>
                </motion.li>
              ))}
              <motion.li className="note" {...motionPresets.item(3)}>
                <p>
                  {L(
                    "릴리즈는 서명돼 있지만 공증은 받지 않았어요. “개발자를 확인할 수 없다”고 나오면 Orbit.app을 우클릭해서 열기를 누르거나, 시스템 설정 › 개인정보 보호 및 보안에서 허용해 주세요. 업데이트는 GitHub 릴리즈에서 스스로 해요.",
                    "Releases are signed but not notarized. If macOS says the developer can't be verified, right-click Orbit.app and choose Open, or allow it in System Settings › Privacy & Security. Orbit updates itself from GitHub releases.",
                  )}
                </p>
              </motion.li>
            </ol>
            <motion.div className="side" {...motionPresets.rise}>
              <h3>{L("권한은 쓰는 곳에만 받아요.", "It asks only for what it uses.")}</h3>
              <dl className="perms">
                {permissions.map(([k, v]) => (
                  <div key={k[1]}>
                    <dt>{L(...k)}</dt>
                    <dd>{L(...v)}</dd>
                  </div>
                ))}
              </dl>
              <h3>{L("직접 빌드하려면", "To build it yourself")}</h3>
              <pre>
                <code>{`brew install xcodegen
git clone ${GITHUB}.git
cd Orbit && xcodegen generate
python3 tools/i18n.py
open Orbit.xcodeproj`}</code>
              </pre>
            </motion.div>
          </div>
        </section>

        <motion.section className="end" {...motionPresets.rise}>
          <div className="end-orbit" aria-hidden="true">
            <OrbitMark className="end-mark" />
          </div>
          <h2>{L("메뉴 막대, 오늘 비워도 돼요.", "Clear out your menu bar today.")}</h2>
          <div className="cta cta-center">
            <a className="btn btn-brand btn-lg" href={DOWNLOAD} data-track="orbit_download">
              <Icon name="download" className="btn-ico" />
              {L("Mac용 다운로드", "Download for Mac")}
            </a>
            <a className="btn btn-lg" href={FILM[lang]}>
              {L("소개 영상 보기", "Watch the film")}
              <Icon name="arrow" className="btn-ico" />
            </a>
          </div>
        </motion.section>
      </main>

      <SiteFooter
        lang={lang}
        width={1200}
        brand={
          <Link href="/orbit" aria-label="Orbit">
            <Wordmark />
          </Link>
        }
        line={L("Orbit은 캡처, 클립보드, 창 정리를 앱 하나에 모은 무료 오픈소스 맥 앱이에요.", "Orbit is a free, open source Mac app that puts capture, clipboard and windows in one place.")}
        nav={
          <>
            <a href={DOWNLOAD}>{L("다운로드", "Download")}</a>
            <a href={GITHUB}>{L("소스 코드", "Source code")}</a>
            <a href={`${GITHUB}/issues`}>{L("문제 알리기", "Report an issue")}</a>
            <button type="button" lang={other} onClick={() => setLang(other)}>
              {lang === "ko" ? "English" : "한국어"}
            </button>
          </>
        }
        aside={<Link href="/">{L("아홀로틀이 만들어요", "Made by Axolotl")}</Link>}
      />
    </Root>
  );
}

function Orbits() {
  return (
    <svg className="orbits" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform="translate(1120 430) rotate(-21.8)">
        {[300, 430, 560, 700, 860].map((r, i) => (
          <ellipse key={r} rx={r} ry={r * 0.92} className={i === 2 ? "o o-2" : "o"} />
        ))}
      </g>
    </svg>
  );
}

const PageStyle = createGlobalStyle<{ $scheme: "light" | "dark"; $lang: "ko" | "en" }>`
  html, body { overflow-x: clip; }
  html body {
    background: ${(p) => orbit[p.$scheme].page};
    color: ${(p) => orbit[p.$scheme].ink};
    font: 16px/1.55 ${fonts.text};
    word-break: ${(p) => (p.$lang === "ko" ? "keep-all" : "normal")};
    overflow-wrap: ${(p) => (p.$lang === "ko" ? "anywhere" : "normal")};
  }
`;

const Root = styled.div`
  ${orbitCss}

  color: var(--ink);
  font: 16px/1.55 var(--font);
  -webkit-font-smoothing: antialiased;

  h1, h2, h3 { margin: 0; text-wrap: balance; }
  p { margin: 0; text-wrap: pretty; }
  ul, ol, dl, dd { margin: 0; padding: 0; list-style: none; }
  figure { margin: 0; }
  img { display: block; max-width: 100%; height: auto; }
  a { color: inherit; }
  code, pre, kbd { font-family: var(--mono); }
  a:focus-visible, button:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; border-radius: 10px; }

  .skip { position: absolute; left: -999px; top: 8px; z-index: 30; padding: 8px 12px; border-radius: 8px; background: var(--ink); color: var(--page); }
  .skip:focus { left: 8px; }

  .top { position: sticky; top: 0; z-index: 20; background: color-mix(in srgb, var(--page) 80%, transparent); backdrop-filter: saturate(1.4) blur(18px); -webkit-backdrop-filter: saturate(1.4) blur(18px); border-bottom: 1px solid var(--line); }
  .top-in { display: flex; align-items: center; justify-content: space-between; max-width: 1200px; height: 60px; margin: 0 auto; padding: 0 28px; }
  .brand { display: inline-flex; text-decoration: none; color: var(--ink); }
  .wordmark { display: inline-flex; align-items: center; gap: 9px; font: 700 19px/1 var(--display); letter-spacing: -0.03em; }
  .wordmark-mark { width: 26px; height: 26px; }
  .nav { display: flex; align-items: center; gap: 2px; }
  .nav > a:not(.btn), .nav .lang { padding: 6px 11px; border-radius: 9px; font-size: 14.5px; color: var(--ink-2); text-decoration: none; }
  .nav .lang { margin: 0; border: 0; background: none; font: inherit; font-size: 14.5px; cursor: pointer; }
  .nav > a:not(.btn):hover, .nav .lang:hover { color: var(--ink); background: var(--surface); }
  .nav .btn { margin-left: 10px; }

  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 42px; padding: 0 20px; border-radius: 999px; background: var(--surface); color: var(--ink); box-shadow: inset 0 0 0 1px var(--line); font-size: 15px; font-weight: 600; text-decoration: none; white-space: nowrap; transition: background 0.2s, transform 0.2s; }
  .btn:hover { background: var(--raised); }
  .btn:active { transform: scale(0.98); }
  .btn-ink { background: var(--ink); color: var(--page); box-shadow: none; }
  .btn-ink:hover { background: color-mix(in srgb, var(--ink) 84%, var(--page)); }
  .btn-brand { background: var(--brand); color: #fff; box-shadow: 0 12px 30px -12px color-mix(in srgb, var(--brand) 80%, transparent); }
  .btn-brand:hover { background: color-mix(in srgb, var(--brand) 88%, #000); }
  .btn-sm { height: 34px; padding: 0 15px; font-size: 14px; }
  .btn-lg { height: 50px; padding: 0 24px; font-size: 16px; }
  .btn-ico { width: 17px; height: 17px; }
  .cta { display: flex; flex-wrap: wrap; gap: 10px; }
  .cta-center { justify-content: center; }

  main { overflow: hidden; }
  section { position: relative; }
  .sec-head { max-width: 1140px; margin: 0 auto 48px; padding: 0 28px; }
  .eyebrow { margin-bottom: 14px; font: 600 13px/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--brand); }
  h2 { font-family: var(--display); font-size: clamp(32px, 4vw, 54px); font-weight: 700; line-height: 1.08; letter-spacing: -0.04em; }
  &[data-lang="ko"] h2 { line-height: 1.22; letter-spacing: -0.03em; }
  .dim { color: var(--ink-3); }

  /* hero */
  .hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 40px; max-width: 1200px; min-height: min(820px, calc(100svh - 60px)); margin: 0 auto; padding: 72px 28px 96px; }
  .orbits { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: -1; }
  .orbits .o { fill: none; stroke: var(--line); stroke-width: 1; }
  .orbits .o-2 { stroke-dasharray: 2 8; stroke: var(--line-2); }
  .hero-copy { position: relative; }
  .tag { display: inline-flex; align-items: center; gap: 9px; height: 32px; padding: 0 14px 0 12px; border-radius: 999px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); font-size: 13.5px; font-weight: 500; color: var(--ink-2); }
  .tag-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--brand); }
  h1 { margin-top: 26px; font-family: var(--display); font-size: clamp(44px, 6.2vw, 84px); font-weight: 760; line-height: 1.0; letter-spacing: -0.05em; }
  &[data-lang="ko"] h1 { font-size: clamp(40px, 5.4vw, 72px); line-height: 1.14; letter-spacing: -0.04em; }
  .lede b { font-weight: 600; color: var(--ink); white-space: nowrap; }
  .lede { max-width: 500px; margin-top: 24px; font-size: 18px; line-height: 1.6; color: var(--ink-2); }
  .hero .cta { margin-top: 34px; }
  .meta { margin-top: 20px; font-size: 13.5px; color: var(--ink-3); }
  .hero-ring { position: relative; display: grid; justify-items: center; gap: 28px; }
  .ring-hint { font-size: 13px; color: var(--ink-3); }

  /* window */
  .window { padding: 40px 0 0; }
  .window-head { max-width: 1140px; margin: 0 auto; padding: 0 28px; }
  .window-shot { position: relative; max-width: 1080px; margin: 56px auto 0; padding: 0 28px; }
  .window-shot img { width: 100%; border-radius: 14px; box-shadow: var(--shot); }

  /* keys */
  .keys { padding: clamp(100px, 12vw, 170px) 0 0; }
  .key-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 56px; max-width: 1140px; margin: 0 auto; padding: 0 28px; }
  .key-list li { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 24px; align-items: start; padding: 30px 0; border-top: 1px solid var(--line); }
  .caps { display: flex; gap: 6px; flex-wrap: wrap; }
  .caps kbd { display: grid; place-items: center; min-width: 46px; height: 46px; padding: 0 10px; border-radius: 11px; background: var(--key); box-shadow: var(--key-edge); font: 600 17px/1 var(--font); color: var(--ink); }
  .caps kbd[data-wide] { font-size: 15px; padding: 0 14px; }
  .key-list h3 { font-size: 18px; font-weight: 650; letter-spacing: -0.02em; }
  .key-list p { margin-top: 6px; font-size: 15px; line-height: 1.6; color: var(--ink-2); }

  /* features */
  .features { padding: clamp(100px, 12vw, 170px) 0 0; }
  .gallery { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 40px; align-items: start; max-width: 1200px; margin: 0 auto; padding: 0 28px; }
  .tabs { display: grid; gap: 2px; position: sticky; top: 88px; }
  .tab { display: grid; padding: 14px 18px; border: 0; border-radius: 16px; background: none; color: var(--ink-3); font: inherit; text-align: left; cursor: pointer; transition: background 0.25s, color 0.25s; }
  .tab:hover { color: var(--ink); }
  .tab[aria-selected="true"] { background: var(--surface); color: var(--ink); }
  .tab-title { display: flex; align-items: center; gap: 10px; font-size: 19px; font-weight: 650; letter-spacing: -0.02em; }
  .tab[aria-selected="true"] .tab-title::after { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--brand); }
  .tab-body { display: block; overflow: hidden; }
  .tab-body > span { display: block; padding-top: 8px; font-size: 14.5px; line-height: 1.6; color: var(--ink-2); }
  .stage { position: relative; display: grid; padding: clamp(20px, 4vw, 48px); border-radius: 28px; background: var(--side); box-shadow: inset 0 0 0 1px var(--line); overflow: hidden; }
  .stage img { grid-area: 1 / 1; position: relative; width: 100%; border-radius: 12px; box-shadow: var(--shot); }

  /* all */
  .all { padding: clamp(100px, 12vw, 170px) 0 0; }
  .cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 48px; max-width: 1140px; margin: 0 auto; padding: 0 28px; }
  .col h3 { padding-bottom: 14px; margin-bottom: 4px; border-bottom: 1px solid var(--line-2); font: 600 13px/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-2); }
  .col li { display: grid; gap: 3px; padding: 14px 0; border-bottom: 1px solid var(--line); }
  .col b { font-size: 16px; font-weight: 600; letter-spacing: -0.015em; }
  .col span { font-size: 14px; line-height: 1.5; color: var(--ink-2); }

  /* quiet */
  .quiet { max-width: 1200px; margin: clamp(100px, 12vw, 170px) auto 0; padding: 0 16px; }
  .quiet-in { position: relative; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 48px 64px; align-items: end; padding: clamp(40px, 6vw, 80px); border-radius: 36px; background: #0b0b0c; color: #fafafa; overflow: hidden; }
  &[data-scheme="dark"] .quiet-in { background: #141416; box-shadow: inset 0 0 0 1px var(--line); }
  .quiet-mark { position: absolute; left: -110px; top: -150px; width: 480px; color: #fafafa; opacity: 0.06; }
  .quiet-mark .sat { fill: #ff7338; opacity: 1; }
  .quiet h2 { position: relative; color: #fafafa; }
  .facts { position: relative; display: grid; gap: 22px; }
  .facts li { display: grid; gap: 4px; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / 0.12); }
  .facts b { font-size: 16.5px; font-weight: 600; }
  .facts span { font-size: 14.5px; line-height: 1.6; color: #9c9ca3; }

  /* install */
  .install { padding: clamp(100px, 12vw, 170px) 0 0; }
  .install-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 56px; max-width: 1140px; margin: 0 auto; padding: 0 28px; }
  .steps { display: grid; gap: 12px; align-content: start; }
  .steps li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 16px; align-items: center; padding: 18px 20px; border-radius: 20px; background: var(--surface); }
  .steps .num { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--page); box-shadow: inset 0 0 0 1px var(--line); font: 600 16px/1 var(--mono); }
  .steps p { font-size: 16px; line-height: 1.5; }
  .steps a { text-underline-offset: 4px; }
  .steps code { padding: 2px 7px; border-radius: 6px; background: var(--page); box-shadow: inset 0 0 0 1px var(--line); font-size: 13.5px; }
  .steps .note { display: block; padding: 18px 20px; background: var(--brand-soft); }
  .steps .note p { font-size: 14.5px; line-height: 1.6; color: var(--ink); }
  .side h3 { margin-bottom: 14px; font-size: 16px; font-weight: 650; }
  .side h3 + * { margin-bottom: 36px; }
  .perms > div { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 16px; padding: 12px 0; border-top: 1px solid var(--line); font-size: 14.5px; }
  .perms dt { font-weight: 600; }
  .perms dd { color: var(--ink-2); }
  .side pre { margin: 0; padding: 20px 22px; border-radius: 18px; background: #0b0b0c; color: #e6e6e9; font-size: 13.5px; line-height: 1.75; overflow-x: auto; }
  &[data-scheme="dark"] .side pre { background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); }

  /* end */
  .end { display: grid; justify-items: center; gap: 30px; padding: clamp(120px, 14vw, 200px) 28px clamp(60px, 8vw, 110px); text-align: center; }
  .end-orbit { position: relative; display: grid; place-items: center; width: 120px; height: 120px; border-radius: 28px; background: #0b0b0c; box-shadow: 0 30px 60px -24px rgb(0 0 0 / 0.5), inset 0 0 0 1px rgb(255 255 255 / 0.08); }
  .end-mark { width: 84px; height: 84px; color: #fff; }
  .end h2 { max-width: 760px; }

  @media (max-width: 960px) {
    .top-in { padding: 0 18px; }
    .nav-hide { display: none; }
    .hero { grid-template-columns: minmax(0, 1fr); min-height: 0; padding: 56px 24px 72px; gap: 64px; text-align: left; }
    .hero-ring { order: 2; }
    .gallery { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 0 16px; }
    .tabs { position: static; display: flex; overflow-x: auto; gap: 6px; padding: 0 8px 4px; scrollbar-width: none; }
    .tabs::-webkit-scrollbar { display: none; }
    .tab { flex: none; padding: 9px 16px; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--line); }
    .tab-title { font-size: 15px; }
    .tab[aria-selected="true"] .tab-title::after { display: none; }
    .tab-body { display: none; }
    .stage { border-radius: 22px; }
    .key-list { grid-template-columns: minmax(0, 1fr); }
    .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .quiet-in { grid-template-columns: minmax(0, 1fr); }
    .install-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 640px) {
    .top-in { padding: 0 14px; }
    .nav .lang { padding: 6px 8px; }
    .sec-head, .window-head, .key-list, .cols, .install-grid { padding-left: 20px; padding-right: 20px; }
    .window-shot { padding: 0 12px; margin-top: 36px; }
    .window-shot img { border-radius: 9px; }
    .hero { padding: 40px 20px 56px; }
    .lede { font-size: 16.5px; }
    .hero .cta .btn { flex: 1 1 100%; }
    .key-list li { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .caps kbd { min-width: 40px; height: 40px; font-size: 15px; }
    .cols { grid-template-columns: minmax(0, 1fr); gap: 36px; }
    .stage { padding: 14px; border-radius: 18px; }
    .stage img { border-radius: 8px; }
    .quiet { padding: 0 8px; }
    .quiet-in { border-radius: 26px; padding: 40px 24px; }
    .quiet-mark { width: 300px; left: auto; right: -90px; top: -90px; }
    .perms > div { grid-template-columns: minmax(0, 1fr); gap: 2px; }
    .steps li { grid-template-columns: 36px minmax(0, 1fr); padding: 16px; }
    .steps .num { width: 36px; height: 36px; font-size: 14px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;
