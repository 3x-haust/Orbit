import { cssVars, fonts } from "@axolotl/kit";

export const orbitLight = {
  "page": "#ffffff",
  "side": "#f6f6f7",
  "surface": "#f4f4f5",
  "raised": "#e9e9eb",
  "ink": "#0b0b0c",
  "ink-2": "#6b6b70",
  "ink-3": "#a1a1a6",
  "line": "rgb(0 0 0 / 0.09)",
  "line-2": "rgb(0 0 0 / 0.14)",
  "brand": "#f55c1a",
  "brand-soft": "rgb(245 92 26 / 0.12)",
  "ring": "#f4f4f5",
  "ring-edge": "rgb(0 0 0 / 0.08)",
  "slot": "#ffffff",
  "slot-edge": "rgb(0 0 0 / 0.08)",
  "key": "linear-gradient(180deg, #ffffff, #f1f1f3)",
  "key-edge": "inset 0 0 0 1px rgb(0 0 0 / 0.1), 0 1px 0 rgb(0 0 0 / 0.12), 0 2px 6px -2px rgb(0 0 0 / 0.12)",
  "shot": "0 50px 100px -30px rgb(0 0 0 / 0.35), 0 0 0 1px rgb(0 0 0 / 0.08)",
  "glow": "radial-gradient(60% 70% at 50% 45%, rgb(245 92 26 / 0.10), transparent 70%)",
};

export const orbitDark: Partial<typeof orbitLight> = {
  "page": "#0b0b0c",
  "side": "#070708",
  "surface": "#141416",
  "raised": "#242427",
  "ink": "#fafafa",
  "ink-2": "#9c9ca3",
  "ink-3": "#5f5f66",
  "line": "rgb(255 255 255 / 0.09)",
  "line-2": "rgb(255 255 255 / 0.15)",
  "brand": "#ff7338",
  "brand-soft": "rgb(255 115 56 / 0.16)",
  "ring": "#111113",
  "ring-edge": "rgb(255 255 255 / 0.08)",
  "slot": "#1c1c1f",
  "slot-edge": "rgb(255 255 255 / 0.07)",
  "key": "linear-gradient(180deg, #2a2a2e, #1e1e21)",
  "key-edge": "inset 0 0 0 1px rgb(255 255 255 / 0.08), inset 0 1px 0 rgb(255 255 255 / 0.08), 0 2px 0 rgb(0 0 0 / 0.6)",
  "shot": "0 50px 120px -30px rgb(0 0 0 / 0.9), 0 0 0 1px rgb(255 255 255 / 0.1)",
  "glow": "radial-gradient(60% 70% at 50% 45%, rgb(255 115 56 / 0.14), transparent 70%)",
};

export const orbit = { light: orbitLight, dark: { ...orbitLight, ...orbitDark } };

export const orbitCss = `
${cssVars({ ...orbitLight, font: fonts.text, display: fonts.display, mono: fonts.mono })}
&[data-scheme="dark"] {
${cssVars(orbitDark)}
}
`;
