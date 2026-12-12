import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styled from "styled-components";

import { ease } from "@axolotl/kit";

import { Icon, type IconName } from "./icons";

export type Slot = { icon: IconName; label: string; keys?: string[] };

const POS = ["위", "오른쪽 위", "오른쪽", "오른쪽 아래", "아래", "왼쪽 아래", "왼쪽", "왼쪽 위"];
const POS_EN = ["Top", "Top right", "Right", "Bottom right", "Bottom", "Bottom left", "Left", "Top left"];

type Props = {
  slots: Slot[];
  lang: "ko" | "en";
  size?: string;
  active?: number;
  onActive?: (i: number) => void;
  onPick?: (i: number) => void;
  cycle?: boolean;
  orbit?: boolean;
  where?: boolean;
  className?: string;
};

export function Ring({ slots, lang, size = "min(420px, 80vw)", active: controlled, onActive, onPick, cycle = true, orbit = true, where = true, className }: Props) {
  const [own, setOwn] = useState(0);
  const active = controlled ?? own;
  const setActive = (i: number) => {
    setOwn(i);
    onActive?.(i);
  };
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "-10% 0px" });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!cycle || held || !seen || reduce) return;
    const t = window.setTimeout(() => setActive((active + 1) % slots.length), 2200);
    return () => window.clearTimeout(t);
  }, [cycle, held, seen, reduce, slots.length, active]);

  const slot = slots[active];
  const n = slots.length;

  return (
    <Wrap
      ref={ref}
      className={className}
      style={{ "--size": size } as CSSProperties}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {orbit && (
        <div className="orbit-path" aria-hidden="true">
          <span className="satellite" />
        </div>
      )}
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
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={() => {
                setHeld(true);
                setActive(i);
              }}
              onBlur={() => setHeld(false)}
              onClick={() => {
                setActive(i);
                onPick?.(i);
              }}
            >
              <motion.span className="slot-in" animate={{ scale: on ? 1.1 : 1 }} transition={{ duration: 0.4, ease }}>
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
              transition={{ duration: 0.24, ease }}
            >
              <b>{slot.label}</b>
              {where && <span>{(lang === "ko" ? POS : POS_EN)[Math.round((active / n) * 8) % 8]}</span>}
              {slot.keys && (
                <span className="hub-keys">
                  {slot.keys.map((k, j) => (
                    <kbd key={j}>{k}</kbd>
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
  position: relative;
  width: var(--size);
  aspect-ratio: 1;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;

  .orbit-path {
    position: absolute;
    inset: -8%;
    border-radius: 50%;
    border: 1px dashed var(--line-2);
    animation: orbit-spin 48s linear infinite;
    pointer-events: none;
  }
  .satellite {
    position: absolute;
    left: 50%;
    top: -5px;
    width: 10px;
    height: 10px;
    margin-left: -5px;
    border-radius: 50%;
    background: var(--brand);
    box-shadow: 0 0 0 4px var(--desk);
  }
  @keyframes orbit-spin {
    to { transform: rotate(360deg); }
  }

  &::before {
    content: "";
    position: absolute;
    inset: 22% 4% -16%;
    background: radial-gradient(closest-side, rgb(0 0 0 / 0.3), rgb(0 0 0 / 0.12) 55%, transparent);
    pointer-events: none;
  }
  .disc {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--ring);
    backdrop-filter: blur(24px) saturate(1.4);
    -webkit-backdrop-filter: blur(24px) saturate(1.4);
    box-shadow: inset 0 0 0 1px var(--ring-edge);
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
    transition: background 0.2s, color 0.2s, box-shadow 0.2s;
  }
  .slot[data-on] .slot-in {
    background: var(--brand);
    color: #fff;
    box-shadow: 0 10px 26px -8px color-mix(in srgb, var(--brand) 70%, transparent);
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
    gap: 3px;
    padding: 0 8px;
  }
  .hub-in b {
    font-size: max(13px, calc(var(--size) * 0.04));
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }
  .hub-in > span:not(.hub-keys) {
    font-size: 11.5px;
    color: var(--ink-2);
  }
  .hub-keys {
    display: flex;
    gap: 3px;
    margin-top: 5px;
  }
  .hub-keys kbd {
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    display: grid;
    place-items: center;
    border-radius: 5px;
    font: 600 11px/1 var(--font);
    background: var(--key);
    box-shadow: var(--key-edge);
  }

  @media (max-width: 640px) {
    .hub-in > span:not(.hub-keys) { font-size: 12px; }
    .hub-keys kbd { min-width: 22px; height: 22px; font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .orbit-path { animation: none; }
  }
`;
