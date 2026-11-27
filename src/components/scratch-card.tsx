"use client";
import { useEffect, useRef, useState } from "react";
import { MediaImage } from "./media";

export function ScratchCard({ text, image }: { text: string; image: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const strokes = useRef(0);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (revealed) return;
    const node = canvas.current;
    if (!node) return;
    const paint = () => {
      const bounds = node.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.round(bounds.width * ratio);
      node.height = Math.round(bounds.height * ratio);
      const context = node.getContext("2d");
      if (!context) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalCompositeOperation = "source-over";
      context.fillStyle = "#b4a8ba";
      context.fillRect(0, 0, bounds.width, bounds.height);
      context.fillStyle = "#fffafc";
      context.font = "600 18px system-ui";
      context.textAlign = "center";
      context.fillText("Skrap her ✨", bounds.width / 2, bounds.height / 2);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed]);
  const scratch = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    const bounds = node.getBoundingClientRect();
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(event.clientX - bounds.left, event.clientY - bounds.top, 24, 0, Math.PI * 2);
    context.fill();
    strokes.current++;
    if (strokes.current > 85) setRevealed(true);
  };
  return <section className="scratch-card" aria-label="Skrapelodd">
    <div className="scratch-surface">
      <div className="scratch-prize">{image && <MediaImage src={image} alt="Overraskelsen i skrapeloddet"/>}{text && <p>{text}</p>}</div>
      {!revealed && <canvas ref={canvas} aria-label="Skrap med finger eller mus for å vise innholdet" onPointerDown={event=>{drawing.current=true;event.currentTarget.setPointerCapture(event.pointerId);scratch(event);}} onPointerMove={scratch} onPointerUp={()=>{drawing.current=false;}} onPointerCancel={()=>{drawing.current=false;}}/>}
    </div>
    {!revealed && <button type="button" className="text-link" onClick={()=>setRevealed(true)}>Vis innhold uten å skrape</button>}
  </section>;
}
