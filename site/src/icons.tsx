import type { ReactElement } from "react";

export type IconName = "area" | "clipboard" | "search" | "half" | "translate" | "awake" | "picker" | "spell" | "download" | "github" | "arrow" | "menubar" | "sound" | "system" | "display" | "folder";

const paths: Record<IconName, ReactElement> = {
  area: (
    <>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
    </>
  ),
  clipboard: (
    <>
      <rect x="8" y="8" width="11" height="12.5" rx="2" />
      <path d="M5 15.5V5.5A1.5 1.5 0 0 1 6.5 4H14" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  half: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="M12 5v14" />
      <path d="M6 8h3.5M6 11h3.5" />
    </>
  ),
  translate: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5V16h-.5A1.5 1.5 0 0 1 4 14.5z" />
      <path d="m9 13 3-7 3 7M10.2 10.8h3.6" />
    </>
  ),
  awake: (
    <>
      <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M9 3.5c-.8 1 .8 2-.2 3.2M12.5 3.5c-.8 1 .8 2-.2 3.2" />
    </>
  ),
  picker: (
    <>
      <path d="m14.5 6.5 3 3M16 5a2.1 2.1 0 0 1 3 3l-1.5 1.5-3-3z" />
      <path d="m14.5 8-8.2 8.2-.8 3.3 3.3-.8L17 10.5" />
    </>
  ),
  spell: (
    <>
      <path d="M3.5 15 6.5 7l3 8M4.6 12.3h3.8" />
      <path d="M12 15V7.5h2.2a1.9 1.9 0 0 1 0 3.8H12h2.6a1.9 1.9 0 0 1 0 3.7z" />
      <path d="m15 19 2 2 4-4.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 19.5h14" />
    </>
  ),
  github: (
    <path
      stroke="none"
      fill="currentColor"
      d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3"
    />
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  menubar: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M3 9h18M14 6.8h.01M16.8 6.8h.01M19 6.8h.01" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3l4.5-4v13L7 14.5H4z" />
      <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  system: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9 3.5V6M15 3.5V6M9 18v2.5M15 18v2.5M3.5 9H6M3.5 15H6M18 9h2.5M18 15h2.5" />
    </>
  ),
  display: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M9 20h6M12 16.5V20" />
      <circle cx="12" cy="10.5" r="2.2" />
    </>
  ),
  folder: <path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.3A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z" />,
};

export function Icon({ name, className = "ico" }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
