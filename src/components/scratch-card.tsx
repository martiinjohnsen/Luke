"use client";
import { useEffect, useRef, useState } from "react";
import { MediaImage } from "./media";

export function ScratchCard({ text, image, onReveal }: { text: string; image: string; /** Forhåndsvisningen: kalles når innholdet er skrapt fram. */ onReveal?: () => void }) {
  const shortText = !image && text.trim().length <= 24;
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { if (revealed) onReveal?.(); }, [revealed]);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const paint = () => {
      // Størrelsen uten skalering (luka kan være midt i åpningsanimasjonen når lerretet tegnes første gang).
      const bounds = { width: node.clientWidth, height: node.clientHeight };
      if (bounds.width < 1 || bounds.height < 1) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(bounds.width * ratio);
      const height = Math.round(bounds.height * ratio);
      if (node.width === width && node.height === height) return;
      node.width = width;
      node.height = height;
      const context = node.getContext("2d");
      if (!context) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalCompositeOperation = "source-over";
      const theme = getComputedStyle(node).getPropertyValue("--theme-color").trim() || "#756383";
      // Mørk modus: mørk grunn med kalenderfargen over (ellers ble belegget nesten hvitt).
      const dark = document.documentElement.dataset.theme === "dark";
      context.fillStyle = dark ? "#26252b" : "#ffffff";
      context.fillRect(0, 0, bounds.width, bounds.height);
      context.globalAlpha = dark ? 0.42 : 0.45;
      context.fillStyle = theme;
      context.fillRect(0, 0, bounds.width, bounds.height);
      context.globalAlpha = 1;
      const sheen = context.createLinearGradient(0, 0, bounds.width, bounds.height);
      sheen.addColorStop(0, dark ? "#ffffff1a" : "#ffffff38");
      sheen.addColorStop(0.5, dark ? "#ffffff04" : "#ffffff08");
      sheen.addColorStop(1, dark ? "#ffffff12" : "#ffffff26");
      context.fillStyle = sheen;
      context.fillRect(0, 0, bounds.width, bounds.height);
      let grain = 52711;
      for (let y = 0; y < bounds.height; y += 3) {
        for (let x = 0; x < bounds.width; x += 3) {
          grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0;
          const shade = grain & 255;
          context.fillStyle = shade < 128 ? (dark ? "#ffffff12" : "#ffffff22") : (dark ? "#00000028" : "#3b30421c");
          context.fillRect(x + (grain % 3), y + ((grain >>> 8) % 3), 1, 1);
        }
      }
      context.strokeStyle = dark ? "#f1e9f6" : theme;
      context.lineWidth = 1.7;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.save();
      context.translate(bounds.width / 2 - 20, bounds.height / 2 - 45);
      context.scale(1.7, 1.7);
      context.stroke(new Path2D("M8 14V4a2 2 0 0 1 4 0v7M12 9a2 2 0 0 1 4 0v3M16 11a2 2 0 0 1 4 0v5c0 4-3 6-7 6h-2c-2 0-3-1-4-2l-4-5a2 2 0 0 1 3-3l2 2"));
      context.restore();
      context.fillStyle = dark ? "#f1e9f6" : theme;
      context.font = "600 16px system-ui";
      context.textAlign = "center";
      context.fillText("Skrap her", bounds.width / 2, bounds.height / 2 + 39);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const scratch = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    // Fingeren regnes om til lerretets egne mål, så skrapingen følger fingeren også om noe rundt er skalert.
    const bounds = node.getBoundingClientRect();
    const sx = bounds.width ? node.clientWidth / bounds.width : 1, sy = bounds.height ? node.clientHeight / bounds.height : 1;
    const point = { x: (event.clientX - bounds.left) * sx, y: (event.clientY - bounds.top) * sy };
    context.globalCompositeOperation = "destination-out";
    context.lineWidth = 30;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(lastPoint.current?.x ?? point.x, lastPoint.current?.y ?? point.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPoint.current = point;
  };
  const finish = () => {
    drawing.current = false;
    lastPoint.current = null;
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context || revealed) return;
    const { data, width, height } = context.getImageData(0, 0, node.width, node.height);
    const step = Math.max(4, Math.round((window.devicePixelRatio || 1) * 4));
    let cleared = 0, sampled = 0;
    for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
      sampled++;
      if (data[(y * width + x) * 4 + 3] < 16) cleared++;
    }
    if (sampled > 0 && cleared / sampled >= 0.68) setRevealed(true);
  };
  return <section className="scratch-card" aria-label="Skrapelodd">
    <div className="scratch-surface">
      <div className={`scratch-prize${image ? "" : " is-text-only"}${shortText ? " is-short-text" : ""}`}>{image && <MediaImage src={image} alt="Overraskelsen i skrapeloddet"/>}{text && <p>{text}</p>}</div>
      <canvas ref={canvas} className={revealed ? "is-revealed" : ""} aria-hidden={revealed} aria-label="Skrap med finger eller mus for å vise innholdet" onPointerDown={event=>{drawing.current=true;try{event.currentTarget.setPointerCapture(event.pointerId);}catch{/* Uten fastholding. */}scratch(event);}} onPointerMove={scratch} onPointerUp={finish} onPointerCancel={finish}/>
    </div>
    {!revealed && <button type="button" className="text-link" onClick={()=>setRevealed(true)}>Vis innhold uten å skrape</button>}
  </section>;
}
