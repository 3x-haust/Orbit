import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

import { ease } from "@axolotl/kit";

import { Icon, type IconName } from "./icons";

export type Slot = { icon: IconName; label: string; keys?: string[] };

const POS = ["위", "오른쪽 위", "오른쪽", "오른쪽 아래", "아래", "왼쪽 아래", "왼쪽", "왼쪽 위"];
const POS_EN = ["Top", "Top right", "Right", "Bottom right", "Bottom", "Bottom left", "Left", "Top left"];

export function Ring({ slots, lang }: { slots: Slot[]; lang: "ko" | "en" }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-10% 0px" });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (held || !seen || reduce) return;
    const t = window.setInterval(() => setActive((i) => (i + 1) % slots.length), 2200);
    return () => window.clearInterval(t);
  }, [held, seen, reduce, slots.length]);

  const slot = slots[active];
  const n = slots.length;

  return (
    <Wrap ref={ref} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <div className="orbit-path" aria-hidden="true">
        <span className="satellite" />
      </div>
      <div className="disc">
        <svg className="spokes" viewBox="0 0 100 100" aria-hidden="true">
          {slots.map((_, i) => {
            const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
            return <line key={i} x1={50 + 17 * Math.cos(a)} y1={50 + 17 * Math.sin(a)} x2={50 + 49 * Math.cos(a)} y2={50 + 49 * Math.sin(a)} />;
          })}
          <circle cx="50" cy="50" r="33.5" className="dash" />
        </svg>
        {slots.map((s, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const on = i === active;
          return (
            <button
              key={s.label}
              type="button"
              className="slot"
              data-on={on || undefined}
              aria-pressed={on}
              aria-label={s.label}
              style={{ left: `${50 + 33.5 * Math.cos(a)}%`, top: `${50 + 33.5 * Math.sin(a)}%` }}
              onPointerEnter={() => setActive(i)}
              onFocus={() => {
                setHeld(true);
                setActive(i);
              }}
              onBlur={() => setHeld(false)}
              onClick={() => setActive(i)}
            >
              <motion.span className="slot-in" animate={{ scale: on ? 1.12 : 1 }} transition={{ duration: 0.4, ease }}>
                <Icon name={s.icon} className="slot-ico" />
              </motion.span>
            </button>
          );
        })}
        <div className="hub">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              className="hub-in"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease }}
            >
              <b>{slot.label}</b>
              <span>{(lang === "ko" ? POS : POS_EN)[Math.round((active / n) * 8) % 8]}</span>
              {slot.keys && (
                <span className="hub-keys">
                  {slot.keys.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Wrap>
  );
}

const Wrap = styled.div`
  --size: min(500px, 86vw);
  position: relative;
  width: var(--size);
  aspect-ratio: 1;
  margin: 0 auto;
  user-select: none;

  .orbit-path {
    position: absolute;
    inset: -7%;
    border-radius: 50%;
    border: 1px dashed var(--line-2);
    animation: orbit-spin 48s linear infinite;
  }
  .satellite {
    position: absolute;
    left: 50%;
    top: -6px;
    width: 12px;
    height: 12px;
    margin-left: -6px;
    border-radius: 50%;
    background: var(--brand);
    box-shadow: 0 0 0 5px var(--page), 0 0 18px 2px color-mix(in srgb, var(--brand) 55%, transparent);
  }
  @keyframes orbit-spin {
    to { transform: rotate(360deg); }
  }

  .disc {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--ring);
    box-shadow: inset 0 0 0 1px var(--ring-edge), 0 40px 90px -40px rgb(0 0 0 / 0.35);
  }
  .spokes {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    stroke: var(--line);
    stroke-width: 0.25;
    fill: none;
  }
  .spokes .dash {
    stroke: var(--line-2);
    stroke-dasharray: 0.6 1.6;
  }

  .slot {
    position: absolute;
    width: 19%;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    cursor: pointer;
    border-radius: 50%;
  }
  .slot-in {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: var(--slot);
    box-shadow: inset 0 0 0 1px var(--slot-edge);
    transition: background 0.25s, color 0.25s, box-shadow 0.25s;
  }
  .slot[data-on] .slot-in {
    background: var(--brand);
    color: #fff;
    box-shadow: 0 10px 30px -6px color-mix(in srgb, var(--brand) 60%, transparent);
  }
  .slot-ico {
    width: 42%;
    height: 42%;
  }
  .slot:focus-visible {
    outline: 2px solid var(--brand);
    outline-offset: 4px;
  }

  .hub {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 36%;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: var(--slot);
    box-shadow: inset 0 0 0 1px var(--slot-edge);
    display: grid;
    place-items: center;
    text-align: center;
  }
  .hub-in {
    display: grid;
    justify-items: center;
    gap: 4px;
    padding: 0 10px;
  }
  .hub-in b {
    font-size: clamp(14px, 3.4vw, 18px);
    font-weight: 650;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }
  .hub-in > span:not(.hub-keys) {
    font-size: 12.5px;
    color: var(--ink-2);
  }
  .hub-keys {
    display: flex;
    gap: 3px;
    margin-top: 6px;
  }
  .hub-keys kbd {
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    font: 600 11.5px/1 var(--font);
    background: var(--key);
    box-shadow: var(--key-edge);
  }

  @media (max-width: 640px) {
    .hub-keys kbd { min-width: 19px; height: 19px; font-size: 10.5px; padding: 0 4px; }
    .hub-in > span:not(.hub-keys) { font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .orbit-path { animation: none; }
  }
`;
