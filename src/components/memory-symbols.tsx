import type { MemorySymbol } from "@/lib/model";

/** Egne, enkle juletegninger til memorykortene (24×24). */
const art: Record<MemorySymbol, React.ReactNode> = {
  star: <path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1L3.2 9.2l6.1-.8Z" fill="#e2b33c" />,
  tree: <><path d="M12 2.5 5.5 11h3L5 16h14l-3.5-5h3Z" fill="#3f7d55" /><rect x="10.6" y="16" width="2.8" height="4" rx=".6" fill="#7a5236" /></>,
  bell: <><path d="M12 3.5a5.5 5.5 0 0 0-5.5 5.5v4.2L4.8 16.4h14.4l-1.7-3.2V9A5.5 5.5 0 0 0 12 3.5Z" fill="#d9a63a" /><circle cx="12" cy="18.6" r="2" fill="#a8742a" /></>,
  heart: <path d="M12 20.5s-8-4.9-8-10.6A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8 2.7c0 5.7-8 10.6-8 10.6Z" fill="#c7485f" />,
  snowflake: <g stroke="#5b8fc7" strokeWidth="1.8" strokeLinecap="round" fill="none"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /><path d="M9.8 4.8 12 6.6l2.2-1.8M9.8 19.2 12 17.4l2.2 1.8" /></g>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="1.5" fill="#b8455a" /><rect x="3" y="7" width="18" height="4" rx="1" fill="#d25a6f" /><path d="M11 7h2v13h-2Z" fill="#f0d27a" /><path d="M12 7c-3-4-6-2-4 0Zm0 0c3-4 6-2 4 0Z" fill="#f0d27a" /></>,
  candy: <><path d="M14 20V8a3 3 0 0 0-6 0" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" /><path d="M14 20V8a3 3 0 0 0-6 0" fill="none" stroke="#d24a5c" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="2.2 2.2" /></>,
  mitten: <path d="M8 3.5h6a2 2 0 0 1 2 2v6.5l2.2-2a1.8 1.8 0 0 1 2.5 2.6L16 17v3.5H7V5.5a2 2 0 0 1 1-2Z" fill="#4f6fb0" />,
  moon: <path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5Z" fill="#e8c35a" />,
  candle: <><rect x="9" y="9" width="6" height="12" rx="1" fill="#e9e1d4" /><path d="M12 2.8c2 2.3 2.2 4 0 5.4-2.2-1.4-2-3.1 0-5.4Z" fill="#f0a63a" /></>,
  bauble: <><circle cx="12" cy="14" r="7" fill="#7b5aa6" /><rect x="10" y="4.5" width="4" height="3" rx=".8" fill="#d6b24a" /><path d="M6 13c2 1.5 10 1.5 12 0" stroke="#e6cf8a" strokeWidth="1.4" fill="none" /></>,
  stocking: <><path d="M8 3h8v9l-4.5 6.5a3.4 3.4 0 0 1-5.7-3.7L8 13Z" fill="#c54457" /><rect x="7.5" y="3" width="9" height="3.4" rx="1" fill="#f3efe8" /></>,
  cookie: <><circle cx="12" cy="6.5" r="3" fill="#b8763f" /><path d="M7 10.5h10l-1.5 2 1.5 7h-3.5L12 16l-1.5 3.5H7l1.5-7Z" fill="#b8763f" /><circle cx="12" cy="12" r=".9" fill="#fff" /><circle cx="12" cy="14.5" r=".9" fill="#fff" /></>,
  cocoa: <><path d="M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" fill="#8a5a3c" /><path d="M16 11h1.5a2.3 2.3 0 0 1 0 4.6H16" stroke="#8a5a3c" strokeWidth="1.8" fill="none" /><path d="M8.5 3.5c-1 1.5 1 2 0 3.5M12 3.5c-1 1.5 1 2 0 3.5" stroke="#b9a7b7" strokeWidth="1.3" fill="none" strokeLinecap="round" /></>,
  house: <><path d="M3.5 11 12 4l8.5 7" fill="#b8455a" /><rect x="5.5" y="10" width="13" height="10" fill="#e4c59a" /><rect x="10.3" y="14" width="3.4" height="6" fill="#8a5a3c" /><path d="M3.5 11 12 4l8.5 7" stroke="#8f3446" strokeWidth="1.6" fill="none" strokeLinejoin="round" /></>,
  holly: <><path d="M12 13c-3-1-5.5-.3-7.5 1.5 1.2-2.4.8-4.6-.5-6.5 2.5.7 5.5 1.5 8 5Zm0 0c3-1 5.5-.3 7.5 1.5-1.2-2.4-.8-4.6.5-6.5-2.5.7-5.5 1.5-8 5Z" fill="#3f7d55" /><circle cx="10.6" cy="14.6" r="1.8" fill="#c7485f" /><circle cx="13.4" cy="14.6" r="1.8" fill="#c7485f" /><circle cx="12" cy="12.6" r="1.8" fill="#d75a6e" /></>,
  sled: <><path d="M5 9h12v4H5Z" fill="#b8455a" /><path d="M3 16h15a3 3 0 0 0 3-3" stroke="#6b4b36" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M7 13v3M15 13v3" stroke="#6b4b36" strokeWidth="1.6" /></>,
  angel: <><circle cx="12" cy="6.5" r="2.6" fill="#f1d2b8" /><ellipse cx="12" cy="3.2" rx="2.6" ry=".9" fill="none" stroke="#e2b33c" strokeWidth="1.2" /><path d="M7.5 20 12 10l4.5 10Z" fill="#f4f0fa" stroke="#c9bde0" strokeWidth="1" /><path d="M10 12c-4-2-6.5 0-6.5 2.5 2 0 4.5-.5 6.5-2.5Zm4 0c4-2 6.5 0 6.5 2.5-2 0-4.5-.5-6.5-2.5Z" fill="#e9e2f4" /></>,
};
export const memorySymbolNames: Record<MemorySymbol, string> = {
  star: "Stjerne", tree: "Juletre", bell: "Bjelle", heart: "Hjerte", snowflake: "Snøkrystall", gift: "Gave", candy: "Polkagris", mitten: "Vott",
  moon: "Måne", candle: "Lys", bauble: "Julekule", stocking: "Julestrømpe", cookie: "Pepperkake", cocoa: "Kakao", house: "Hus", holly: "Kristtorn", sled: "Kjelke", angel: "Engel",
};
export function MemorySymbolArt({ symbol, size = 40 }: { symbol: MemorySymbol; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{art[symbol]}</svg>;
}
