import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import styled, { createGlobalStyle, useTheme } from "styled-components";

import { ease, fonts, Link, motionPresets, SiteFooter, usePrefs } from "@axolotl/kit";

import { DOWNLOAD, FILM, GITHUB, features, groups, headline, permissions, ringSlots } from "./copy";
import { orbit, orbitCss } from "./design";
import { Icon } from "./icons";
import { OrbitMark, Wordmark } from "./mark";
import { Ring } from "./Ring";
import { shots } from "./shots";

type Lang = "ko" | "en";

function useClock(lang: Lang) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);
  const locale = lang === "ko" ? "ko-KR" : "en-US";
  const day = new Intl.DateTimeFormat(locale, { month: lang === "ko" ? "long" : "short", day: "numeric", weekday: "short" }).format(now);
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(now);
  return { day, time };
}

function MenuBar({ lang, L, other, setLang }: { lang: Lang; L: <T>(ko: T, en: T) => T; other: Lang; setLang: (l: Lang) => void }) {
  const { day, time } = useClock(lang);
  return (
    <header className="bar">
      <nav className="bar-in" aria-label={L("사이트", "Site")}>
        <div className="bar-left">
          <Link className="bar-mark" href="/orbit" aria-label="Orbit">
            <OrbitMark className="bar-mark-svg" />
          </Link>
          <Link className="bar-app" href="/orbit">
            Orbit
          </Link>
          <a className="bar-item hide-s" href="#features">
            {L("기능", "Features")}
          </a>
          <a className="bar-item hide-s" href="#install">
            {L("설치", "Install")}
          </a>
          <a className="bar-item hide-m" href={GITHUB}>
            GitHub
          </a>
        </div>
        <div className="bar-right">
          <button type="button" className="bar-item" lang={other} onClick={() => setLang(other)}>
            {lang === "ko" ? "EN" : "한"}
          </button>
          <a className="bar-item bar-get" href={DOWNLOAD} data-track="orbit_download">
            {L("다운로드", "Download")}
          </a>
          <span className="bar-clock" aria-hidden="true">
            <span className="hide-s">{day}</span> {time}
          </span>
        </div>
      </nav>
    </header>
  );
}

type Note = { id: number; slot: number };

function Desktop({ lang, L }: { lang: Lang; L: <T>(ko: T, en: T) => T }) {
  const desk = useRef<HTMLElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number; id: number } | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [touched, setTouched] = useState(false);
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const slots = ringSlots.map((s) => ({ icon: s.icon, keys: s.keys, label: L(...s.label) }));

  const place = (x: number, y: number) => {
    const el = desk.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const size = Math.min(380, r.width * 0.78);
    const half = size / 2 + 14;
    const cx = Math.min(Math.max(x, half), r.width - half);
    const cy = Math.min(Math.max(y, half + 8), r.height - half);
    setPos((p) => ({ x: cx, y: cy, id: (p?.id ?? 0) + 1 }));
  };

  useEffect(() => {
    const el = desk.current;
    if (!el) return;
    const resize = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      place(width > 840 ? width * .64 : width / 2, width > 840 ? height * .47 : Math.min(height * .32, 290));
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.code === "Space") {
        const el = desk.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        e.preventDefault();
        setTouched(true);
        const p = last.current ?? { x: r.width / 2, y: r.height / 2 };
        place(p.x, p.y);
      }
      if (e.key === "Escape") setPos(null);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 4200);
    return () => window.clearTimeout(t);
  }, [note]);

  const down = (e: ReactPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTouched(true);
    place(e.clientX - r.left, e.clientY - r.top);
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    last.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const picked = note ? ringSlots[note.slot] : null;

  return (
    <section className="desk" ref={desk} data-note={note ? "" : undefined} onPointerDown={down} onPointerMove={move} aria-label={L("Orbit 링 체험", "Try the Orbit ring")}>
      <svg className="desk-orbits" viewBox="-500 -500 1000 1000" aria-hidden="true">
        <g transform="rotate(-24)">
          {[272, 358, 478, 680, 872].map((r, i) => (
            <ellipse key={r} rx={r} ry={r * .9} className={i === 1 ? "o o-dash" : "o"} />
          ))}
          {Array.from({ length: 72 }, (_, i) => (
            <path key={i} transform={`scale(1 .9) rotate(${i * 5})`} d={i % 6 ? "M358 0h7" : "M358 0h19"} className="tick" />
          ))}
        </g>
      </svg>

      <motion.p className="desk-hint" animate={{ opacity: touched ? 0 : 1 }} transition={{ duration: 0.4 }}>
        {L("아무 데나 눌러 보세요.", "Click anywhere.")}
        <span className="hide-s">{L(" ⌃⌥Space도 돼요.", " ⌃⌥Space works too.")}</span>
      </motion.p>

      <ul className="icons" aria-label={L("바탕화면", "Desktop")}>
        <li>
          <a href={DOWNLOAD} data-track="orbit_download">
            <span className="file-ico dmg" aria-hidden="true">
              <OrbitMark className="dmg-mark" />
            </span>
            <span className="file-name">Orbit.dmg</span>
          </a>
        </li>
        <li>
          <a href={GITHUB}>
            <span className="file-ico" aria-hidden="true">
              <Icon name="folder" className="folder" />
            </span>
            <span className="file-name">{L("소스 코드", "Source code")}</span>
          </a>
        </li>
        <li>
          <a href={FILM[lang]}>
            <span className="file-ico movie" aria-hidden="true">
              <span className="movie-play" />
            </span>
            <span className="file-name">{L("소개 영상.mp4", "Launch film.mp4")}</span>
          </a>
        </li>
      </ul>

      <AnimatePresence>
        {pos && (
          <motion.div
            key={pos.id}
            className="ring-at"
            style={{ left: pos.x, top: pos.y }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.55, rotate: -24 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.42, ease }}
          >
            <Ring
              lang={lang}
              slots={slots}
              size="min(380px, 78vw)"
              where={false}
              active={active}
              onActive={setActive}
              onPick={(i) => setNote((n) => ({ id: (n?.id ?? 0) + 1, slot: i }))}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {picked && note && (
          <motion.div
            key={note.id}
            className="note"
            role="status"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.4, ease }}
          >
            <span className="note-app" aria-hidden="true">
              <OrbitMark className="note-mark" />
            </span>
            <span className="note-text">
              <b>{L(...picked.label)}</b>
              <span>{L(...picked.body)}</span>
            </span>
            {picked.keys && <span className="note-keys">{picked.keys.join(" ")}</span>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="corner">
        <motion.h1 {...motionPresets.enter(0)}>
          <span className="sr">{L("스크린샷, 클립보드, 창 정리, 번역… 앱 하나로 다 돼요.", "Screenshots, clipboard, window snapping, translation… all in one app.")}</span>
          <span className="list" aria-hidden="true">
            {headline[lang].map((word, i) => {
              const last = i === headline[lang].length - 1;
              return (
                <Fragment key={word}>
                  <span className="item" data-on={active === i || undefined}>
                    {word}
                    {last ? (
                      <span className="ell" data-on={active > i || undefined}>
                        ...
                      </span>
                    ) : (
                      ","
                    )}
                  </span>{" "}
                </Fragment>
              );
            })}
            <span className="tail">{L(...headline.tail)}</span>
          </span>
        </motion.h1>
        <motion.p className="corner-line" {...motionPresets.enter(1)}>
          {L("⌃⌥Space를 누르면 포인터 옆에 이 링이 열려요.", "Press ⌃⌥Space and this ring opens at your pointer.")}
        </motion.p>
        <motion.div className="corner-cta" {...motionPresets.enter(2)}>
          <a className="btn btn-brand" href={DOWNLOAD} data-track="orbit_download">
            <Icon name="download" className="btn-ico" />
            {L("Mac용 다운로드", "Download for Mac")}
          </a>
          <span className="corner-meta">{L("무료 · 오픈소스 · macOS 15 이상", "Free · Open source · macOS 15+")}</span>
        </motion.div>
      </div>
    </section>
  );
}

function Window({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`win ${className ?? ""}`}>
      <div className="win-bar">
        <span className="lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {title && <span className="win-title">{title}</span>}
      </div>
      <div className="win-body">{children}</div>
    </div>
  );
}

export function OrbitHome() {
  const scheme = useTheme().scheme;
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const L = <T,>(ko: T, en: T) => (lang === "ko" ? ko : en);
  const other: Lang = lang === "ko" ? "en" : "ko";
  const [tab, setTab] = useState(0);
  const feature = features[tab];
  const pane = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    setZoom(false);
    pane.current?.scrollTo({ left: 0 });
  }, [tab]);

  return (
    <Root data-scheme={scheme} data-lang={lang}>
      <PageStyle $scheme={scheme} $lang={lang} />
      <a className="skip" href="#main">
        {L("본문 바로가기", "Skip to content")}
      </a>
      <MenuBar lang={lang} L={L} other={other} setLang={setLang} />

      <main id="main">
        <Desktop lang={lang} L={L} />

        <section className="sec sec-features" id="features" aria-labelledby="features-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="label">{L("기능", "Features")}</p>
            <h2 id="features-h">{L("예전엔 이 칸마다 앱이 하나씩 있었어요.", "Each of these used to be its own app.")}</h2>
          </motion.div>
          <div className="feat">
            <div className="feat-ring">
              <Ring
                lang={lang}
                cycle={false}
                orbit={false}
                where={false}
                size="min(340px, 82vw)"
                active={tab}
                onActive={setTab}
                slots={features.map((f) => ({ icon: f.icon, label: L(...f.title), keys: f.keys }))}
              />
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={feature.id + lang}
                  className="feat-body"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3, ease }}
                >
                  {L(...feature.body)}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className="feature-shot">
              <button type="button" className="zoom" aria-expanded={zoom} aria-controls="orbit-example" onClick={() => setZoom(!zoom)}>
                {zoom ? L("전체 보기", "Fit to screen") : L("화면 확대", "Enlarge screenshot")}
              </button>
              <figure className="pane" id="orbit-example" data-zoom={zoom} ref={pane}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.img
                    key={feature.id + lang}
                    src={shots[feature.id as keyof typeof shots][lang]}
                    loading="lazy"
                    decoding="async"
                    width={1682}
                    height={1300}
                    alt={L(`Orbit 앱의 ${feature.title[0]} 화면`, `The ${feature.title[1]} page in the Orbit app`)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease }}
                  />
                </AnimatePresence>
              </figure>
              {zoom && <p className="swipe">{L("옆으로 밀어서 나머지 화면을 볼 수 있어요.", "Swipe sideways to see the rest.")}</p>}
            </div>
          </div>
        </section>

        <section className="sec sec-all" aria-labelledby="all-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <h2 id="all-h">{L("들어 있는 기능은 전부 27가지예요.", "Everything it does, all 27.")}</h2>
          </motion.div>
          <div className="all">
            {groups.map((g, gi) => (
              <motion.div className="all-col" key={g.title[1]} {...motionPresets.item(gi)}>
                <h3 className="all-title">
                  {L(...g.title)} <span>{g.items.length}</span>
                </h3>
                <dl>
                  {g.items.map(([name, line]) => (
                    <div key={name[1]}>
                      <dt>{L(...name)}</dt>
                      <dd>{L(...line)}</dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="sec sec-quiet" aria-labelledby="quiet-h">
          <motion.h2 id="quiet-h" {...motionPresets.rise}>
            {L("계정도, 서버도, 분석도 없어요.", "No account. No server. No telemetry.")}
          </motion.h2>
          <ul className="facts">
            {[
              [L("데이터는 이 맥에만 있어요.", "Your data stays on this Mac."), L("인터넷은 직접 고른 번역·맞춤법 엔진과 업데이트 확인에만 써요.", "It goes online only for the translation and spelling engines you pick, and to check for updates.")],
              [L("맥 앱답게 가벼워요.", "Light, because it is native."), L("SwiftUI와 AppKit으로 만들었어요. Electron은 안 써요.", "Built with SwiftUI and AppKit. No Electron.")],
              [L("무료고, 코드가 다 공개돼 있어요.", "Free, and all the code is public."), L("MIT 라이선스예요. 직접 빌드해서 써도 돼요.", "MIT licensed. Build it yourself if you like.")],
            ].map(([t, b], i) => (
              <motion.li key={i} {...motionPresets.item(i)}>
                <span className="fact-dot" aria-hidden="true" />
                <b>{t}</b>
                <span>{b}</span>
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="sec sec-install" id="install" aria-labelledby="install-h">
          <motion.div className="sec-head" {...motionPresets.rise}>
            <p className="label">{L("설치", "Install")}</p>
            <h2 id="install-h">{L("받아서 끌어다 놓으면 끝나요.", "Download it, drag it, done.")}</h2>
          </motion.div>
          <div className="install">
            <motion.div {...motionPresets.rise}>
              <Window className="dmg-win" title="Orbit">
                <div className="dmg-row">
                  <span className="dmg-item">
                    <span className="dmg-app" aria-hidden="true">
                      <OrbitMark className="dmg-app-mark" />
                    </span>
                    Orbit
                  </span>
                  <svg className="dmg-arrow" viewBox="0 0 120 24" aria-hidden="true">
                    <path d="M4 12h106M100 4l10 8-10 8" />
                  </svg>
                  <span className="dmg-item">
                    <span className="dmg-folder" aria-hidden="true">
                      <Icon name="folder" className="folder" />
                    </span>
                    {L("응용 프로그램", "Applications")}
                  </span>
                </div>
              </Window>
            </motion.div>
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
              <motion.li className="note-line" {...motionPresets.item(3)}>
                <p>
                  {L(
                    "릴리즈는 서명돼 있지만 공증은 받지 않았어요. “개발자를 확인할 수 없다”고 나오면 Orbit.app을 우클릭해서 열기를 누르거나, 시스템 설정 › 개인정보 보호 및 보안에서 허용해 주세요. 업데이트는 GitHub 릴리즈에서 스스로 해요.",
                    "Releases are signed but not notarized. If macOS says the developer can't be verified, right-click Orbit.app and choose Open, or allow it in System Settings › Privacy & Security. Orbit updates itself from GitHub releases.",
                  )}
                </p>
              </motion.li>
            </ol>
          </div>
          <div className="install-more">
            <motion.div {...motionPresets.rise}>
              <h3>{L("권한은 쓰는 곳에만 받아요.", "It asks only for what it uses.")}</h3>
              <dl className="perms">
                {permissions.map(([k, v]) => (
                  <div key={k[1]}>
                    <dt>{L(...k)}</dt>
                    <dd>{L(...v)}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
            <motion.div {...motionPresets.rise}>
              <h3>{L("직접 빌드하려면", "To build it yourself")}</h3>
              <Window className="term" title="zsh">
                <pre>
                  <code>{`$ brew install xcodegen
$ git clone ${GITHUB}.git
$ cd Orbit && xcodegen generate
$ python3 tools/i18n.py
$ open Orbit.xcodeproj`}</code>
                </pre>
              </Window>
            </motion.div>
          </div>
        </section>

        <motion.section className="sec sec-end" {...motionPresets.rise}>
          <span className="end-app" aria-hidden="true">
            <OrbitMark className="end-mark" />
          </span>
          <h2>{L("다운로드는 하나만 하면 돼요.", "Just the one download.")}</h2>
          <div className="end-cta">
            <a className="btn btn-brand btn-lg" href={DOWNLOAD} data-track="orbit_download">
              <Icon name="download" className="btn-ico" />
              {L("Mac용 다운로드", "Download for Mac")}
            </a>
            <a className="btn btn-lg" href={GITHUB}>
              <Icon name="github" className="btn-ico" />
              {L("소스 코드", "Source code")}
            </a>
          </div>
        </motion.section>
      </main>

      <SiteFooter
        lang={lang}
        width={1200}
        brand={
          <Link className="foot-brand" href="/orbit" aria-label="Orbit">
            <Wordmark />
          </Link>
        }
        line={L("Orbit은 스크린샷, 클립보드, 창 정리, 번역을 앱 하나에 모은 무료 오픈소스 맥 앱이에요.", "Orbit is a free, open source Mac app with screenshots, clipboard, window snapping and translation in one place.")}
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

const PageStyle = createGlobalStyle<{ $scheme: "light" | "dark"; $lang: Lang }>`
  @font-face {
    font-family: "Do Hyeon";
    src: url("/projects/orbit/fonts/do-hyeon.woff2") format("woff2");
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }
  html, body { overflow-x: clip; }
  html body {
    background: ${(p) => orbit[p.$scheme].desk};
    color: ${(p) => orbit[p.$scheme].ink};
    font: 15px/1.5 ${fonts.text};
    word-break: ${(p) => (p.$lang === "ko" ? "keep-all" : "normal")};
    overflow-wrap: ${(p) => (p.$lang === "ko" ? "anywhere" : "normal")};
  }
`;

const Root = styled.div`
  ${orbitCss}

  color: var(--ink);
  font: 15px/1.5 var(--font);
  -webkit-font-smoothing: antialiased;

  h1, h2, h3 { margin: 0; text-wrap: balance; }
  p { margin: 0; text-wrap: pretty; }
  ul, ol, dl, dd { margin: 0; padding: 0; list-style: none; }
  img { display: block; max-width: 100%; height: auto; }
  a { color: inherit; }
  code, pre { font-family: var(--mono); }
  kbd { font-family: var(--font); }
  a:focus-visible, button:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; border-radius: 6px; }

  .skip { position: absolute; left: -999px; top: 4px; z-index: 40; padding: 6px 10px; border-radius: 6px; background: var(--ink); color: var(--desk); }
  .skip:focus { left: 8px; }

  /* menu bar */
  .bar { position: sticky; top: 0; z-index: 30; height: 30px; background: var(--bar); backdrop-filter: blur(30px) saturate(1.6); -webkit-backdrop-filter: blur(30px) saturate(1.6); box-shadow: 0 0.5px 0 var(--line-2); }
  .bar-in { display: flex; align-items: center; justify-content: space-between; height: 100%; padding: 0 10px; font-size: 13.5px; }
  .bar-left, .bar-right { display: flex; align-items: center; gap: 2px; min-width: 0; }
  .bar-mark { display: grid; place-items: center; width: 34px; height: 24px; border-radius: 5px; color: var(--ink); }
  .bar-mark-svg { width: 17px; height: 17px; }
  .bar-app { padding: 2px 9px; border-radius: 5px; font-weight: 700; text-decoration: none; }
  .bar-item { padding: 2px 9px; border: 0; border-radius: 5px; background: none; color: var(--ink); font: inherit; text-decoration: none; cursor: default; white-space: nowrap; }
  a.bar-item, button.bar-item { cursor: pointer; }
  .bar-mark:hover, .bar-app:hover, .bar-item:hover { background: color-mix(in srgb, var(--ink) 12%, transparent); }
  .bar-get { color: var(--brand); font-weight: 600; }
  .bar-clock { padding: 2px 9px 2px 6px; font-variant-numeric: tabular-nums; white-space: nowrap; }

  /* desktop hero */
  .desk { position: relative; height: max(600px, calc(100svh - 30px)); overflow: hidden; cursor: default; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  .desk-orbits { position: absolute; left: 64%; top: 47%; transform: translate(-50%, -50%); width: clamp(710px, 64vw, 1100px); overflow: visible; pointer-events: none; }
  .desk-orbits .o { fill: none; stroke: var(--orbit); stroke-width: 1; }
  .desk-orbits .o-dash { stroke: var(--line-2); }
  .desk-orbits .tick { stroke: var(--line-2); stroke-width: 1.6; }
  .desk-orbits .tick:nth-child(6n) { stroke: var(--brand); }
  .desk-hint { position: absolute; left: 5vw; top: 40px; font: 14px/1.5 var(--mono); color: var(--ink-2); pointer-events: none; }
  .desk-hint::before { content: "⌖"; margin-right: 8px; font-size: 1.35em; color: var(--brand); }

  .icons { position: absolute; right: 22px; top: 22px; transition: opacity 0.3s; display: grid; gap: 10px; justify-items: center; }
  .icons a { display: grid; justify-items: center; gap: 6px; width: 96px; padding: 6px 4px; border-radius: 8px; text-decoration: none; }
  .icons a:hover .file-name, .icons a:focus-visible .file-name { background: var(--brand); color: #fff; }
  .file-ico { display: grid; place-items: center; width: 58px; height: 58px; }
  .file-ico.dmg { width: 52px; height: 52px; border-radius: 13px; background: linear-gradient(180deg, #e9e9ec, #c9c9ce); box-shadow: 0 6px 14px -6px rgb(0 0 0 / 0.5), inset 0 0 0 1px rgb(255 255 255 / 0.5); color: #2b2b2e; }
  .dmg-mark { width: 34px; height: 34px; }
  .folder { width: 58px; height: 58px; fill: color-mix(in srgb, var(--ink) 14%, var(--desk)); stroke: color-mix(in srgb, var(--ink) 30%, transparent); stroke-width: 0.6; }
  .file-ico.movie { width: 46px; height: 56px; border-radius: 5px; background: #1b1b1e; box-shadow: 0 6px 14px -6px rgb(0 0 0 / 0.6), inset 0 0 0 1px rgb(255 255 255 / 0.14); }
  .movie-play { width: 0; height: 0; border-left: 12px solid #fff; border-top: 8px solid transparent; border-bottom: 8px solid transparent; margin-left: 3px; }
  .file-name { padding: 1px 6px; border-radius: 4px; font-size: 12px; font-weight: 500; text-align: center; line-height: 1.3; text-shadow: 0 1px 2px color-mix(in srgb, var(--desk) 80%, transparent); }

  .desk[data-note] .icons { opacity: 0; pointer-events: none; }
  .ring-at { --rs: min(380px, 78vw); position: absolute; z-index: 2; width: var(--rs); height: var(--rs); margin: calc(var(--rs) / -2) 0 0 calc(var(--rs) / -2); }

  .note { position: absolute; z-index: 5; right: 14px; top: 14px; display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; gap: 12px; align-items: center; width: min(360px, calc(100% - 28px)); padding: 12px 14px; border-radius: 16px; background: var(--menu); box-shadow: var(--menu-edge); backdrop-filter: blur(30px) saturate(1.6); -webkit-backdrop-filter: blur(30px) saturate(1.6); }
  .note-app { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 9px; background: #0b0b0c; color: #fff; }
  .note-mark { width: 26px; height: 26px; }
  .note-text { display: grid; gap: 1px; min-width: 0; }
  .note-text b { font-size: 13.5px; font-weight: 650; }
  .note-text span { font-size: 13px; line-height: 1.4; color: var(--ink-2); }
  .note-keys { align-self: start; font-size: 12px; color: var(--ink-3); white-space: nowrap; }

  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .corner { position: absolute; left: 5vw; bottom: 7%; z-index: 1; max-width: 41%; }
  .corner h1 { font: 400 clamp(42px,4.1vw,74px)/1.08 var(--head); letter-spacing: -.025em; }
  .item { display: block; white-space: nowrap; transition: color 0.35s; }
  .item[data-on] { color: var(--brand); }
  .ell { margin-left: 0.04em; letter-spacing: 0.02em; transition: color 0.35s; }
  .ell[data-on] { color: var(--brand); }
  .tail { display: block; margin-top: .22em; font-size: .79em; color: var(--ink); }
  .corner-line { margin-top: 18px; max-width: 420px; font-size: 15px; line-height: 1.6; color: var(--ink-2); }
  .corner-cta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 14px; margin-top: 22px; }
  .corner-meta { font-size: 13px; color: var(--ink-2); }

  .btn { display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 14px; border-radius: 8px; background: var(--surface); color: var(--ink); box-shadow: 0 0 0 0.5px var(--line-2), 0 1px 2px rgb(0 0 0 / 0.08); font-size: 14px; font-weight: 600; text-decoration: none; white-space: nowrap; transition: filter 0.15s, transform 0.15s; }
  .btn:hover { filter: brightness(0.96); }
  &[data-scheme="dark"] .btn:hover { filter: brightness(1.15); }
  .btn:active { transform: scale(0.98); }
  .btn-brand { background: var(--brand); color: #fff; box-shadow: 0 1px 2px rgb(0 0 0 / 0.2); }
  .btn-lg { height: 42px; padding: 0 18px; font-size: 15px; border-radius: 10px; }
  .btn-ico { width: 16px; height: 16px; }

  /* sections */
  main { overflow: hidden; }
  .sec { position: relative; max-width: 1200px; margin: 0 auto; padding: clamp(96px, 11vw, 160px) 32px 0; }
  .label { margin-bottom: 10px; font: 500 12.5px/1 var(--mono); color: var(--ink-3); }
  .sec h2 { font: 400 clamp(30px, 3.2vw, 44px)/1.22 var(--head); letter-spacing: 0; }
  .dim { color: var(--ink-3); }
  .sec-head { margin-bottom: 44px; max-width: 720px; }



  .feat { display: grid; grid-template-columns: 380px minmax(0, 1fr); gap: 48px; align-items: center; }
  .feat-ring { display: grid; justify-items: center; gap: 24px; }
  .feat-body { max-width: 340px; min-height: 4.5em; font-size: 15px; line-height: 1.6; color: var(--ink-2); text-align: center; }
  .win { overflow: hidden; border-radius: 12px; background: var(--win); box-shadow: var(--win-edge); }
  .win-bar { position: relative; display: flex; align-items: center; justify-content: center; height: 34px; background: var(--win-bar); box-shadow: 0 0.5px 0 var(--line-2); }
  .lights { position: absolute; left: 12px; display: flex; gap: 8px; }
  .lights i { width: 12px; height: 12px; border-radius: 50%; background: #ff5f57; }
  .lights i:nth-child(2) { background: #febc2e; }
  .lights i:nth-child(3) { background: #28c840; }
  .win-title { font-size: 13px; font-weight: 600; color: var(--ink-2); }
  .feature-shot { min-width: 0; }
  .zoom, .swipe { display: none; }
  .pane { display: grid; margin: 0; overflow: hidden; border-radius: 14px; background: #0f0f11; box-shadow: var(--shot); }
  .pane img { grid-area: 1 / 1; width: 100%; }

  .all { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; align-items: start; }
  .all-title { display: flex; align-items: baseline; gap: 8px; padding-bottom: 12px; font: 400 24px/1.2 var(--head); }
  .all-title span { font: 500 12.5px/1 var(--mono); color: var(--ink-3); }
  .all dl > div { padding: 11px 0; box-shadow: 0 -0.5px 0 var(--line-2); }
  .all dt { font-size: 14.5px; font-weight: 600; }
  .all dd { margin-top: 2px; font-size: 13.5px; line-height: 1.5; color: var(--ink-2); }

  .sec-quiet { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: start; }
  .sec-quiet h2 { font-size: clamp(34px, 4vw, 54px); }
  .facts { display: grid; gap: 26px; }
  .facts li { display: grid; grid-template-columns: 22px minmax(0, 1fr); column-gap: 14px; row-gap: 4px; }
  .fact-dot { grid-row: span 2; width: 18px; height: 18px; margin-top: 2px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--line-2); position: relative; }
  .fact-dot::after { content: ""; position: absolute; left: -2px; top: 9px; width: 6px; height: 6px; border-radius: 50%; background: var(--brand); }
  .facts b { font-size: 16px; font-weight: 600; }
  .facts span { font-size: 14.5px; line-height: 1.55; color: var(--ink-2); }

  .install { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 48px; align-items: center; }
  .dmg-win .win-body { padding: 48px 32px; background: var(--side); }
  .dmg-row { display: flex; align-items: center; justify-content: center; gap: 22px; }
  .dmg-item { display: grid; justify-items: center; gap: 10px; font-size: 13px; font-weight: 500; }
  .dmg-app { display: grid; place-items: center; width: 92px; height: 92px; border-radius: 21px; background: linear-gradient(180deg, #1d1d20, #050506); box-shadow: 0 10px 24px -10px rgb(0 0 0 / 0.6), inset 0 0 0 1px rgb(255 255 255 / 0.1); color: #fff; }
  .dmg-app-mark { width: 68px; height: 68px; }
  .dmg-folder .folder { width: 96px; height: 96px; }
  .dmg-arrow { width: min(120px, 20vw); height: 24px; fill: none; stroke: var(--ink-3); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .steps { display: grid; gap: 18px; }
  .steps li { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 14px; align-items: baseline; }
  .steps .num { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--line-2); font: 600 13px/1 var(--mono); }
  .steps p { font-size: 15.5px; line-height: 1.55; }
  .steps a { text-underline-offset: 3px; }
  .steps code { font-size: 13.5px; }
  .steps .note-line { display: block; padding-left: 44px; }
  .steps .note-line p { font-size: 13.5px; color: var(--ink-2); }
  .install-more { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; margin-top: 72px; }
  .install-more h3 { margin-bottom: 14px; font-size: 15px; font-weight: 650; }
  .perms > div { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 14px; padding: 10px 0; box-shadow: 0 -0.5px 0 var(--line-2); font-size: 14px; }
  .perms dt { font-weight: 600; }
  .perms dd { color: var(--ink-2); }
  .term .win-body { background: #0d0d0f; }
  .term .win-bar { background: #1c1c1f; }
  .term .win-title { color: #8f8f96; }
  .term pre { margin: 0; padding: 18px 20px; color: #e8e8ea; font-size: 13px; line-height: 1.8; overflow-x: auto; }

  .sec-end { display: grid; justify-items: center; gap: 26px; padding-bottom: clamp(60px, 8vw, 110px); text-align: center; }
  .end-app { display: grid; place-items: center; width: 108px; height: 108px; border-radius: 25px; background: linear-gradient(180deg, #1d1d20, #050506); box-shadow: 0 24px 50px -20px rgb(0 0 0 / 0.6), inset 0 0 0 1px rgb(255 255 255 / 0.1); color: #fff; }
  .end-mark { width: 78px; height: 78px; }
  .end-cta { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }

  .wordmark { display: inline-flex; align-items: center; gap: 9px; font: 700 18px/1 var(--display); letter-spacing: -0.02em; }
  .wordmark-mark { width: 24px; height: 24px; }

  @media (max-width: 960px) {
    .hide-m { display: none; }
    .sec { padding-left: 24px; padding-right: 24px; }
    .sec-quiet, .install, .install-more { grid-template-columns: minmax(0, 1fr); gap: 32px; }
    .feat { grid-template-columns: minmax(0, 1fr); gap: 28px; }
    .all { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  }
  @media (max-width: 840px) {
    .desk-orbits { left: 50%; top: min(32%, 290px); width: min(150vw, 740px); }
    .desk { min-height: 790px; }
    .corner { max-width: none; right: 5vw; bottom: 32px; }
    .corner h1 { font-size: 32px; }
    .item { display: inline-block; }
    .icons { display: none; }
  }
  @media (max-width: 640px) {
    .hide-s { display: none; }
    .bar-in { padding: 0 4px; }
    .desk { height: max(640px, calc(100svh - 30px)); }
    .desk-hint { top: 10px; font-size: 12.5px; width: 90%; text-align: center; }
    .icons { display: none; }
    .corner { max-width: none; left: 20px; right: 20px; bottom: 28px; }
    .corner h1 { font-size: clamp(28px,7.9vw,36px); }
    .item { display: inline-block; }
    .tail { font-size: 1em; }
    .corner-meta { color: var(--ink-2); }
    .desk { min-height: clamp(760px, 140vw, 820px); }
    .note { right: 10px; top: 10px; width: calc(100% - 20px); }
    .sec { padding-left: 18px; padding-right: 18px; }
    .sec-head { margin-bottom: 32px; }
    .all { grid-template-columns: minmax(0, 1fr); gap: 32px; }
    .dmg-win .win-body { padding: 32px 12px; }
    .dmg-row { gap: 10px; }
    .dmg-app { width: 72px; height: 72px; border-radius: 16px; }
    .dmg-app-mark { width: 52px; height: 52px; }
    .dmg-folder .folder { width: 76px; height: 76px; }
    .perms > div { grid-template-columns: minmax(0, 1fr); gap: 2px; font-size: 15px; }

    .bar { height: 44px; }
    .desk { height: max(640px, calc(100svh - 44px)); }
    .bar-in { padding: 0 max(4px, env(safe-area-inset-right)) 0 max(4px, env(safe-area-inset-left)); }
    .bar-mark, .bar-app, .bar-item, .btn { position: relative; }
    .bar-mark::after, .bar-app::after, .bar-item::after, .btn::after { content: ""; position: absolute; inset: min(0px, calc(50% - 22px)) 0; }
    .bar-mark, button.bar-item { min-width: 44px; }
    .steps a { padding: 13px 0; }
    .steps code { white-space: nowrap; }
    .foot-brand { display: inline-flex; padding: 10px 0; margin: -10px 0; }

    .sec { padding-top: 80px; }
    .install-more { margin-top: 56px; }
    .all dt { font-size: 15.5px; }
    .all dd { font-size: 15px; }
    .facts span { font-size: 15px; }

    .zoom { display: block; margin-left: auto; padding: 12px 0; border: none; color: var(--ink); background: none; font-size: 14px; text-decoration: underline; text-underline-offset: 4px; }
    .swipe { display: block; margin-top: 12px; font-size: 14px; color: var(--ink-2); }
    .pane[data-zoom="true"] { display: block; overflow-x: auto; overscroll-behavior-x: contain; }
    .pane[data-zoom="true"] img { width: 760px; max-width: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;
