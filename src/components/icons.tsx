import type { CSSProperties } from "react";
export type IconName =
  | "connect"
  | "sort"
  | "sleigh"
  | "updown"
  | "die"
  | "fork"
  | "flag"
  | "pair"
  | "scissors"
  | "fist"
  | "moon"
  | "bird"
  | "coins"
  | "bolt"
  | "user"
  | "home"
  | "calendar"
  | "sparkles"
  | "settings"
  | "plus"
  | "arrow"
  | "chevron"
  | "close"
  | "check"
  | "heart"
  | "coffee"
  | "leaf"
  | "gift"
  | "image"
  | "mic"
  | "quiz"
  | "video"
  | "message"
  | "eye"
  | "share"
  | "download"
  | "upload"
  | "copy"
  | "trash"
  | "more"
  | "back"
  | "phone"
  | "monitor"
  | "help"
  | "search"
  | "lock"
  | "star"
  | "edit"
  | "external"
  | "cloud"
  | "flame"
  | "scratch"
  | "clock"
  | "hourglass"
  | "tap"
  | "map"
  | "words"
  | "dice"
  | "trophy"
  | "cards"
  | "puzzle"
  | "mallet"
  | "bell"
  | "stack"
  | "glove"
  | "orbit"
  | "note"
  | "gavel"
  | "middle"
  | "spot"
  | "letters"
  | "clover"
  | "cup"
  | "poop"
  | "thumbdown"
  | "turtle"
  | "snowball"
  | "shield"
  | "kettlebell"
  | "warehouse";
const paths: Record<IconName, React.ReactNode> = {
  mic: <><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/></>,
  monitor: <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
  // Samme figur som hver av de to i «pair»: hodet står fritt over skuldrene (før gikk hodet ned i kroppen).
  user: (
    <>
      <circle cx="12" cy="7.5" r="3.6" />
      <path d="M5 20.5c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="16" rx="3" />
      <path d="M8 3v4m8-4v4M4 11h16m-11 4h.01M15 15h.01M9 18h.01" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3ZM20 2v4m-2-2h4" />
    </>
  ),
  settings: (
    <>
      <path d="m10 3-.5 3-2 .9L5 5.5l-2 3 2.4 2V13L3 15l2 3 2.5-1.4 2 .9.5 3h4l.5-3 2-.9L19 18l2-3-2.4-2v-2.5l2.4-2-2-3-2.5 1.4-2-.9L14 3Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  heart: (
    <path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
  ),
  coffee: (
    <>
      <path d="M4 9h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm13 1h2a3 3 0 0 1 0 6h-2M7 3v3m4-3v3m4-3v3M3 22h16" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 3C9 1 2 6 4 14c1 5 7 7 11 3 4-4 4-9 5-14ZM3 22 15 9" />
    </>
  ),
  clock: <><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/></>,
  hourglass: <><path d="M6 2.5h12M6 21.5h12"/><path d="M7.5 2.5v2.2c0 2.6 1.6 4.3 4.5 7.3-2.9 3-4.5 4.7-4.5 7.3v2.2M16.5 2.5v2.2c0 2.6-1.6 4.3-4.5 7.3 2.9 3 4.5 4.7 4.5 7.3v2.2"/><path d="M9.6 7.4h4.8L12 10Z" fill="currentColor" stroke="none"/><path d="M8.8 20.2c.5-1.9 1.8-3 3.2-3s2.7 1.1 3.2 3Z" fill="currentColor" stroke="none"/></>,
  map: <><path d="M12 21.5s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11.2-6.5 11.2Z"/><circle cx="12" cy="10.2" r="2.4"/></>,
  dice: <><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/></>,
  trophy: <><path d="M7.5 3.5h9v5a4.5 4.5 0 0 1-9 0Z"/><path d="M7.5 5.5H4.5v1.5a3 3 0 0 0 3 3M16.5 5.5h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5Z"/></>,
  cards: <><path d="M9 18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/><rect x="9" y="6" width="12" height="15" rx="2"/><path d="M15 10.4l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3Z" fill="currentColor" stroke="none"/></>,
  puzzle: <path d="M4 6.5h5.3a2.7 2.7 0 0 1 5.4 0H20v5.3a2.7 2.7 0 0 0 0 5.4V20H4Z"/>,
  words: <><rect x="2.5" y="5" width="8" height="5.5" rx="1.6"/><rect x="13.5" y="5" width="8" height="5.5" rx="1.6"/><rect x="6" y="13.5" width="12" height="5.5" rx="1.6"/></>,
  tap: <path d="M8 14V4a2 2 0 0 1 4 0v7M12 9a2 2 0 0 1 4 0v3M16 11a2 2 0 0 1 4 0v5c0 4-3 6-7 6h-2c-2 0-3-1-4-2l-4-5a2 2 0 0 1 3-3l2 2"/>,
  scratch: <><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6 10.5c1.2-1.3 2.4 1.3 3.6 0s2.4 1.3 3.6 0 2.4 1.3 3.6 0M6 14c1.2-1.3 2.4 1.3 3.6 0s2.4 1.3 3.6 0"/><circle cx="18" cy="14.5" r="1.4"/></>,
  gift: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v9h14v-9M12 8v13m0-13C5 8 5 2 8 3c3 0 4 5 4 5Zm0 0c7 0 7-6 4-5-3 0-4 5-4 5Z" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8" cy="8" r="1.5" />
      <path d="m3 16 5-5 4 4 4-5 5 6" />
    </>
  ),
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m10 9 5 3-5 3Z" />
    </>
  ),
  message: (
    <path d="M21 12a9 9 0 0 1-9 9 10 10 0 0 1-4-1l-5 1 1-5a10 10 0 0 1-1-4 9 9 0 0 1 18 0Z" />
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.5 10.5 7-4m-7 7 7 4" />
    </>
  ),
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 16v5h16v-5" />,
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V3H3v13h5" />
    </>
  ),
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  back: <path d="M20 12H4m6-6-6 6 6 6" />,
  phone: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="3" />
      <path d="M10 18h4" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
    </>
  ),
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />,
  edit: <path d="m15 4 5 5M3 21l5-1L21 7a2 2 0 0 0-5-5L3 15Z" />,
  external: <path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7" />,
  cloud: <path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11H6Z" />,
  fork: <><path d="M12 2.5v2M12 9v2.5M12 16v5.5"/><path d="M12 4.5h6.2l2.3 2.25-2.3 2.25H12Z"/><path d="M12 11.5H5.8l-2.3 2.25 2.3 2.25H12Z"/><path d="M9 21.5h6"/></>,
  flag: <><path d="M5 21V4"/><path d="M5 4.5h12l-2.5 4 2.5 4H5"/></>,
  moon: <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.6 6.6 0 0 0 10.7 10.7Z"/>,
  fist: <><path d="M7 16V10a1.5 1.5 0 0 1 3 0a1.5 1.5 0 0 1 3 0a1.5 1.5 0 0 1 3 0a1.5 1.5 0 0 1 3 0v6a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z"/><path d="M10 10v3M13 10v3M16 10v3"/><path d="M7 12.5H5.8a1.6 1.6 0 0 0 0 3.2H9"/><path d="M10 21.5h6"/></>,
  scissors: <><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><path d="M14.8 14.8 20 20"/></>,
  pair: <><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 19.5c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><path d="M13.6 14.6c.7-.4 1.5-.6 2.4-.6 3.1 0 5.5 2.3 5.5 5.5"/></>,
  coins: <><ellipse cx="9" cy="6" rx="5.5" ry="2.4"/><path d="M3.5 6v3.6c0 1.3 2.5 2.4 5.5 2.4s5.5-1.1 5.5-2.4V6"/><path d="M3.5 9.6v3.6c0 1.3 2.5 2.4 5.5 2.4"/><ellipse cx="15.5" cy="14.2" rx="5" ry="2.2"/><path d="M10.5 14.2v3.4c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3.4"/></>,
  stack: <><rect x="4.5" y="16" width="15" height="5" rx="1.2"/><rect x="6" y="10.5" width="11" height="5" rx="1.2"/><rect x="8.5" y="5" width="8" height="5" rx="1.2"/></>,
  glove: <><path d="M7 11V7.5A3.5 3.5 0 0 1 10.5 4H14a4 4 0 0 1 4 4v5a5 5 0 0 1-5 5h-2.5A3.5 3.5 0 0 1 7 14.5Z"/><path d="M7 12H5.5a1.5 1.5 0 0 0 0 3H7"/><path d="M9 18.5V21h7v-3"/><path d="M11 8h4"/></>,
  orbit: <><circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v4" strokeWidth="2.6"/><circle cx="17.3" cy="17.3" r="1.6" fill="currentColor"/></>,
  note: <><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></>,
  middle: <><path d="M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3"/></>,
  gavel: <><g transform="rotate(-40 11 10)"><rect x="6" y="3.5" width="10" height="5.5" rx="1.5"/><path d="M11 9v10"/></g><path d="M13 21h8"/></>,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></>,
  mallet: <g transform="rotate(-28 12 12)"><rect x="4.5" y="3.5" width="15" height="6.5" rx="2"/><path d="M9.5 3.5v6.5M14.5 3.5v6.5"/><path d="M12 10v11"/></g>,
  spot: <><rect x="2.5" y="4.5" width="8.5" height="15" rx="2"/><rect x="13" y="4.5" width="8.5" height="15" rx="2"/><circle cx="17.25" cy="9.5" r="1.7"/><circle cx="6.75" cy="9.5" r="1.7"/><path d="M15.2 15h4.1M4.7 15h4.1"/></>,
  clover: <><rect x="9.5" y="4" width="11" height="16" rx="2"/><path d="M9.5 6.6 5.3 7.4a1.8 1.8 0 0 0-1.4 2.1l1.6 8.6a1.8 1.8 0 0 0 2.1 1.4l1.9-.35"/><path d="M15 8.6l1.1 2.2 2.4.35-1.75 1.7.42 2.4L15 14.1l-2.17 1.15.42-2.4-1.75-1.7 2.4-.35Z" fill="currentColor" stroke="none"/></>,
  poop: <><path d="M6 20h12a2.5 2.5 0 0 0 0-5H6a2.5 2.5 0 0 0 0 5Z"/><path d="M8 15h8a2.2 2.2 0 0 0 0-4.4H8A2.2 2.2 0 0 0 8 15Z"/><path d="M10 10.6h4a2 2 0 0 0 .4-4c.4-1.4-.1-2.6-1.2-3.4-.3 1.5-1.6 2.3-3 2.8a2.3 2.3 0 0 0-.2 4.6Z"/></>,
  thumbdown: <><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></>,
  turtle: <><path d="m12 10 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a8 8 0 1 0-16 0v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3l2-4h4Z"/><path d="M4.82 7.9 8 10"/><path d="M15.18 7.9 12 10"/><path d="M16.93 10H20a2 2 0 0 1 0 4H2"/></>,
  // Snøballkrig: snøball med litt struktur. Skjold: treskjold. Sledelasten: kettlebell. Nissens lager: lagerbygning.
  snowball: <><circle cx="12" cy="12" r="8.5"/><path d="M7.5 9.5c1-.8 2.2-.9 3.2-.3M13.5 15.5c1.3.4 2.6 0 3.4-1M9 15.2h.01M15.5 8.5h.01"/></>,
  shield: <><path d="M12 3 4.5 5.8v5.4c0 4.6 3.1 8.3 7.5 9.8 4.4-1.5 7.5-5.2 7.5-9.8V5.8Z"/><path d="M12 3v18M4.8 11h14.4"/></>,
  kettlebell: <><path d="M8.5 9.5 8 7.2a4 4 0 0 1 8 0l-.5 2.3"/><path d="M6.3 11.4A6.8 6.8 0 0 0 7.6 20.5h8.8a6.8 6.8 0 0 0 1.3-9.1A6.8 6.8 0 0 0 6.3 11.4Z"/></>,
  warehouse: <><path d="M3 20.5V9l9-5.5L21 9v11.5"/><path d="M7 20.5v-8h10v8M7 15.2h10M7 17.9h10"/></>,
  connect: <><rect x="2.5" y="7" width="8" height="6.5" rx="1.2"/><path d="M6.5 7v6.5M6.5 7c-.7-2.3-3.6-2.3-3 0 .3.5 1.6.2 3 0Zm0 0c.7-2.3 3.6-2.3 3 0-.3.5-1.6.2-3 0Z"/><rect x="13.5" y="15" width="8" height="6.5" rx="1.2"/><path d="M17.5 15v6.5M17.5 15c-.7-2.3-3.6-2.3-3 0 .3.5 1.6.2 3 0Zm0 0c.7-2.3 3.6-2.3 3 0-.3.5-1.6.2-3 0Z"/><path d="M10.5 10.2h4a3 3 0 0 1 3 3"/></>,
  sort: <><path d="M4 21V9M10 21V9M14 21V9M20 21V9"/><rect x="4.8" y="16.5" width="4.4" height="3.6" rx=".8"/><rect x="4.8" y="12.2" width="4.4" height="3.6" rx=".8"/><rect x="14.8" y="16.5" width="4.4" height="3.6" rx=".8"/><path d="M12 3.5c2.5 0 4.5 1.4 5.2 3.6m0 0 .6-2.2m-.6 2.2-2.2-.5"/></>,
  sleigh: <><path d="M3 17.5h14.5a3.5 3.5 0 0 0 3.5-3.5"/><path d="M5.5 17.5 6.5 15M14.5 17.5l-1-2.5"/><path d="M4.5 15h11a2.5 2.5 0 0 0 2.5-2.5V9h-3l-1.5 3H7L5.5 8.5H3.5Z"/><rect x="8" y="5" width="4.5" height="4" rx=".8"/><path d="M10.25 5v4"/></>,
  updown: <><rect x="4" y="5" width="10" height="14" rx="2"/><path d="M18.5 4v6m-2.3-3.7L18.5 4l2.3 2.3M18.5 20v-6m-2.3 3.7 2.3 2.3 2.3-2.3"/></>,
  die: <><path d="M12 3 20 7.3v9.4L12 21l-8-4.3V7.3Z"/><path d="M4 7.3 12 11.6 20 7.3M12 11.6V21"/><circle cx="12" cy="7.3" r=".9" fill="currentColor" stroke="none"/><circle cx="7.6" cy="12.6" r=".9" fill="currentColor" stroke="none"/><circle cx="16.4" cy="12.6" r=".9" fill="currentColor" stroke="none"/><circle cx="14.6" cy="16.2" r=".9" fill="currentColor" stroke="none"/><circle cx="18.2" cy="14.4" r=".9" fill="currentColor" stroke="none"/></>,
  cup: <><path d="M4 19h16"/><path d="M6.5 19 8 7h8l1.5 12"/><path d="M7.5 11h9"/><circle cx="12" cy="4.5" r="1.4"/></>,
  letters: <><rect x="2.5" y="6.5" width="8.5" height="11" rx="1.8"/><rect x="13" y="6.5" width="8.5" height="11" rx="1.8"/><path d="M4.9 14.8 6.75 9.2l1.85 5.6M5.5 13h2.5"/><path d="M15.6 9.2v5.6h1.6a1.6 1.6 0 0 0 0-3.2h-1.6"/></>,
  bolt: <path d="M13.5 2.5 5 13.5h6.2L10 21.5l9-11.5h-6.3Z"/>,
  bird: <><path d="M14.6 5.2c-2.2 0-3.9 1.6-4.2 3.7-3.3.2-5.9 2.6-5.9 5.6 0 2.9 2.6 5 6.3 5 4.6 0 8-3.6 8-8.4V8.9a3.7 3.7 0 0 0-4.2-3.7Z"/><path d="m18.8 8.6 2.7 1.1-2.7 1"/><path d="M4.7 15.8 2.2 17.6l3.6.4"/><path d="M8.3 13.2c1.4 2.3 4.2 2.9 6.3 1.6"/><circle cx="15.6" cy="8.4" r=".8" fill="currentColor" stroke="none"/></>,
  flame: <path d="M12 22c-4.2 0-7-2.8-7-7 0-2.8 1.5-5 3.2-6.5.1 2.1 1 3 1.8 3.3C9.6 8.4 11 5.1 14 2c-.1 3.8 2.4 5.1 4.1 7.5A9.8 9.8 0 0 1 19 15c0 4.2-2.8 7-7 7Zm0-2c2.6 0 4-1.5 4-3.8 0-1.3-.6-2.4-1.7-3.4-.2 1.6-1 2.5-2.2 3.1-.4-1-1-1.7-1.9-2.4-.3 1.2-2.2 2.2-2.2 3.7C8 18.5 9.4 20 12 20Z" />,
};
export function Icon({
  name,
  size = 20,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  );
}
