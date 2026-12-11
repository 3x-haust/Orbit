import { cssVars, fonts } from "@axolotl/kit";

export const orbitLight = {
  "desk": "#e6e6e9",
  "page": "#e6e6e9",
  "side": "#f2f2f4",
  "surface": "#f6f6f7",
  "raised": "#dcdce0",
  "ink": "#0b0b0c",
  "ink-2": "#5f5f66",
  "ink-3": "#94949b",
  "line": "rgb(0 0 0 / 0.08)",
  "line-2": "rgb(0 0 0 / 0.16)",
  "brand": "#f55c1a",
  "bar": "rgb(246 246 248 / 0.72)",
  "menu": "rgb(250 250 251 / 0.86)",
  "menu-edge": "0 0 0 0.5px rgb(0 0 0 / 0.18), 0 18px 50px -12px rgb(0 0 0 / 0.28)",
  "win": "#ffffff",
  "win-bar": "#f1f1f3",
  "win-edge": "0 0 0 0.5px rgb(0 0 0 / 0.2), 0 30px 80px -24px rgb(0 0 0 / 0.35)",
  "ring": "rgb(248 248 250 / 0.82)",
  "ring-edge": "rgb(0 0 0 / 0.1)",
  "slot": "#ffffff",
  "slot-edge": "rgb(0 0 0 / 0.08)",
  "key": "linear-gradient(180deg, #ffffff, #f1f1f3)",
  "key-edge": "inset 0 0 0 1px rgb(0 0 0 / 0.1), 0 1px 0 rgb(0 0 0 / 0.12)",
  "shot": "0 0 0 0.5px rgb(0 0 0 / 0.2), 0 40px 90px -30px rgb(0 0 0 / 0.4)",
  "orbit": "rgb(0 0 0 / 0.07)",
};

export const orbitDark: Partial<typeof orbitLight> = {
  "desk": "#0a0a0b",
  "page": "#0a0a0b",
  "side": "#111113",
  "surface": "#161618",
  "raised": "#2a2a2e",
  "ink": "#f5f5f6",
  "ink-2": "#9c9ca3",
  "ink-3": "#5f5f66",
  "line": "rgb(255 255 255 / 0.08)",
  "line-2": "rgb(255 255 255 / 0.16)",
  "brand": "#ff7338",
  "bar": "rgb(22 22 24 / 0.72)",
  "menu": "rgb(36 36 40 / 0.86)",
  "menu-edge": "0 0 0 0.5px rgb(255 255 255 / 0.16), 0 18px 50px -12px rgb(0 0 0 / 0.8)",
  "win": "#161618",
  "win-bar": "#1f1f22",
  "win-edge": "0 0 0 0.5px rgb(255 255 255 / 0.16), 0 30px 80px -24px rgb(0 0 0 / 0.9)",
  "ring": "rgb(24 24 27 / 0.82)",
  "ring-edge": "rgb(255 255 255 / 0.09)",
  "slot": "#222225",
  "slot-edge": "rgb(255 255 255 / 0.07)",
  "key": "linear-gradient(180deg, #2c2c30, #1f1f22)",
  "key-edge": "inset 0 0 0 1px rgb(255 255 255 / 0.08), 0 1px 0 rgb(0 0 0 / 0.6)",
  "shot": "0 0 0 0.5px rgb(255 255 255 / 0.14), 0 40px 100px -30px rgb(0 0 0 / 0.95)",
  "orbit": "rgb(255 255 255 / 0.06)",
};

export const orbit = { light: orbitLight, dark: { ...orbitLight, ...orbitDark } };

export const orbitCss = `
${cssVars({ ...orbitLight, font: fonts.text, display: fonts.display, head: `"Do Hyeon", ${fonts.display}`, mono: fonts.mono })}
&[data-scheme="dark"] {
${cssVars(orbitDark)}
}
`;
