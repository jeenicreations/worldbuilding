"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PhotoItem } from "@/lib/types";

interface PhotoLightboxProps {
  photos: PhotoItem[];
  initialIndex: number;
  onClose: () => void;
}

export function PhotoLightbox({
  photos,
  initialIndex,
  onClose,
}: PhotoLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const draggingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const photo = photos[index];

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    resetZoom();
    setIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }, [photos.length, resetZoom]);

  const goNext = useCallback(() => {
    resetZoom();
    setIndex((prev) => (prev + 1) % photos.length);
  }, [photos.length, resetZoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "+" || e.key === "=")
        setZoom((z) => Math.min(4, Number((z + 0.4).toFixed(2))));
      else if (e.key === "-")
        setZoom((z) => {
          const next = Math.max(1, Number((z - 0.4).toFixed(2)));
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, onClose]);

  if (!photo) return null;

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((z) => {
      const next = Math.min(4, Math.max(1, Number((z + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (zoom > 1) {
      setIsDragging(true);
      draggingRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    } else if (e.pointerType === "touch") {
      touchStartRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current.active) return;
    setPan({
      x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY),
    });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    draggingRef.current.active = false;
    setIsDragging(false);
    if (zoom === 1 && touchStartRef.current && e.pointerType === "touch") {
      const dx = e.clientX - touchStartRef.current.x;
      if (dx > 55) goPrev();
      else if (dx < -55) goNext();
      touchStartRef.current = null;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={photo.title}
      >
        {/* Top Controls */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-purple-400/15 bg-black/45">
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {photo.title}
            </p>
            <p className="text-[11px] font-mono text-purple-300/70">
              {index + 1} / {photos.length} • {photo.width}×{photo.height}
              {photo.sourcePages.length > 0
                ? ` • PDF Page ${photo.sourcePages.join(", ")}`
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => {
                  const next = Math.max(1, Number((z - 0.5).toFixed(2)));
                  if (next === 1) setPan({ x: 0, y: 0 });
                  return next;
                })
              }
              aria-label="Zoom out"
              className="p-2 rounded-xl bg-white/5 hover:bg-purple-500/25 border border-purple-400/20 text-purple-100 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline-block w-12 text-center text-xs font-mono text-purple-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))
              }
              aria-label="Zoom in"
              className="p-2 rounded-xl bg-white/5 hover:bg-purple-500/25 border border-purple-400/20 text-purple-100 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={resetZoom}
                aria-label="Reset zoom"
                className="p-2 rounded-xl bg-white/5 hover:bg-purple-500/25 border border-purple-400/20 text-purple-100 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <a
              href={`/api/media/${photo.id}?download=1`}
              aria-label="Download photograph"
              className="p-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/35 text-purple-100"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close full-screen viewer"
              className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div
          className="relative flex-1 flex items-center justify-center overflow-hidden select-none touch-none px-4 py-4"
          onWheel={handleWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onDoubleClick={() =>
            zoom > 1 ? resetZoom() : setZoom(2)
          }
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 z-20 p-3 rounded-2xl bg-black/60 hover:bg-purple-600/50 border border-purple-400/30 text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <img
            src={`/api/media/${photo.id}`}
            alt={photo.title}
            draggable={false}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transition: isDragging ? "none" : "transform 0.2s ease-out",
              cursor: zoom > 1 ? "grab" : "zoom-in",
            }}
            className="max-h-[78vh] max-w-[90vw] object-contain rounded-xl shadow-[0_20px_80px_rgba(0,0,0,0.9)]"
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 z-20 p-3 rounded-2xl bg-black/60 hover:bg-purple-600/50 border border-purple-400/30 text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Caption */}
        <div className="px-4 sm:px-6 py-3 border-t border-purple-400/15 bg-black/55 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-purple-200/80">
          <p className="line-clamp-2">{photo.caption}</p>
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {photo.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-400/25 text-[10px] font-mono text-purple-200"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
