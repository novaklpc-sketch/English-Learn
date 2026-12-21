import type { ReactElement } from "react";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ICONS: Record<string, ReactElement> = {
  home: <path {...stroke} d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  chat: <path {...stroke} d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.5 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />,
  cards: (
    <g {...stroke}>
      <rect x="6" y="7" width="14" height="13" rx="2" />
      <path d="M4 16V5a1 1 0 0 1 1-1h11" />
    </g>
  ),
  wave: <path {...stroke} d="M4 12h1M8 8v8M12 5v14M16 9v6M20 12h0" />,
  more: (
    <g fill="currentColor">
      <circle cx="5.5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="18.5" cy="12" r="1.7" />
    </g>
  ),
  mic: (
    <g {...stroke} strokeWidth={2}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </g>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />,
  play: <path d="M8 5.5v13l10-6.5z" fill="currentColor" />,
  pause: (
    <g fill="currentColor">
      <rect x="7" y="5.5" width="3.5" height="13" rx="1" />
      <rect x="13.5" y="5.5" width="3.5" height="13" rx="1" />
    </g>
  ),
  bulb: <path {...stroke} d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />,
  check: <path {...stroke} strokeWidth={2.2} d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path {...stroke} strokeWidth={2} d="M6 6l12 12M18 6 6 18" />,
  alert: (
    <g {...stroke}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </g>
  ),
  chart: <path {...stroke} d="M5 20V11M12 20V5M19 20v-6" />,
  route: (
    <g {...stroke}>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" />
    </g>
  ),
  target: (
    <g {...stroke}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r=".8" fill="currentColor" />
    </g>
  ),
  gear: (
    <g {...stroke}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </g>
  ),
  palette: (
    <g {...stroke}>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.6-1 1.1-1.9-.6-1-.1-2.1 1.1-2.1H16a5 5 0 0 0 5-5c0-5-4-9-9-9z" />
      <circle cx="7.5" cy="11" r="1.2" fill="currentColor" />
      <circle cx="11" cy="7" r="1.2" fill="currentColor" />
      <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor" />
    </g>
  ),
  chev: <path {...stroke} strokeWidth={2} d="m9 6 6 6-6 6" />,
  back: <path {...stroke} strokeWidth={2} d="m15 6-6 6 6 6" />,
  keyboard: (
    <g {...stroke}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" />
    </g>
  ),
  send: <path {...stroke} d="M5 12 20 4l-4 16-4-7z M12 13l8-9" />,
  flame: <path {...stroke} d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6z" />,
  plus: <path {...stroke} strokeWidth={2} d="M12 5v14M5 12h14" />,
  trash: <path {...stroke} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  download: <path {...stroke} d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
  upload: <path {...stroke} d="M12 20V9m0 0-4 4m4-4 4 4M5 4h14" />,
  music: (
    <g {...stroke}>
      <path d="M9 18V6l11-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </g>
  ),
  link: <path {...stroke} d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  ear: <path {...stroke} d="M8 18c1 2 4 2 5 0 .7-1.5 2-2 3-3.5A6 6 0 1 0 6 9" />,
};

export type IconName = keyof typeof ICONS;

export default function Icon({ name, size = 24, label }: { name: IconName; size?: number; label?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {ICONS[name]}
    </svg>
  );
}
