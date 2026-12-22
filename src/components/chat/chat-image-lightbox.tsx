"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";

type ChatImageLightboxProps = {
  src: string;
  alt: string;
  onClose: () => void;
};

export function ChatImageLightbox({ src, alt, onClose }: ChatImageLightboxProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "+" || event.key === "=") setScale((value) => Math.min(4, value + 0.25));
      if (event.key === "-") setScale((value) => Math.max(1, value - 0.25));
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const clampScale = (value: number) => Math.min(4, Math.max(1, value));

  return (
    <div className="fixed inset-0 z-[80] bg-black/90">
      <div className="absolute right-3 top-3 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setScale((value) => clampScale(value - 0.25))}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
          aria-label="Zoom ud"
        >
          <Minus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setScale((value) => clampScale(value + 0.25))}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
          aria-label="Zoom ind"
        >
          <Plus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
          aria-label="Luk billede"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="flex h-full w-full items-center justify-center overflow-hidden touch-none"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        onWheel={(event) => {
          event.preventDefault();
          setScale((value) => clampScale(value + (event.deltaY < 0 ? 0.15 : -0.15)));
        }}
        onPointerDown={(event) => {
          if (scale === 1) return;
          dragRef.current = {
            x: offset.x,
            y: offset.y,
            startX: event.clientX,
            startY: event.clientY,
          };
        }}
        onPointerMove={(event) => {
          if (!dragRef.current) return;
          setOffset({
            x: dragRef.current.x + (event.clientX - dragRef.current.startX),
            y: dragRef.current.y + (event.clientY - dragRef.current.startY),
          });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            const [first, second] = [event.touches[0], event.touches[1]];
            pinchRef.current = {
              distance: Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY),
              scale,
            };
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length !== 2 || !pinchRef.current) return;
          const [first, second] = [event.touches[0], event.touches[1]];
          const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
          setScale(clampScale(pinchRef.current.scale * (distance / pinchRef.current.distance)));
        }}
        onTouchEnd={() => {
          pinchRef.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="max-h-full max-w-full select-none object-contain"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: "center center",
          }}
        />
      </div>
    </div>
  );
}
