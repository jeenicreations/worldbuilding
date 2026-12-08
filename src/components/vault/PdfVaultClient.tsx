"use client";

import { useState } from "react";
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Images,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import type { PdfDocumentItem, PhotoItem } from "@/lib/types";
import { PrivateWorldScene } from "@/components/three/PrivateWorldScene";
import { PhotoLightbox } from "./PhotoLightbox";

interface PdfVaultClientProps {
  pdfs: PdfDocumentItem[];
  photos: PhotoItem[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfVaultClient({ pdfs, photos }: PdfVaultClientProps) {
  const [previewPdf, setPreviewPdf] = useState<PdfDocumentItem | null>(null);
  const [expandedExtractedPdfId, setExpandedExtractedPdfId] = useState<
    string | null
  >(pdfs[0]?.id ?? null);
  const [lightboxPhotos, setLightboxPhotos] = useState<PhotoItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  return (
    <div className="relative min-h-screen pb-20">
      <PrivateWorldScene />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-fuchsia-300/85 mb-2">
            <Lock className="w-3.5 h-3.5" />
            PROTECTED DOCUMENTS & EXTRACTED ARCHIVE
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white neon-text-glow">
            Private PDF Vault
          </h1>
          <p className="text-sm text-purple-200/75 mt-1">
            Original documents streamed exclusively to authenticated sessions,
            alongside every full-quality extracted image and text note.
          </p>
        </div>

        {pdfs.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center text-purple-200/70">
            No private PDFs stored yet. Upload PDFs from the Admin Dashboard.
          </div>
        ) : (
          <div className="space-y-6">
            {pdfs.map((pdf) => {
              const linkedPhotos = photos.filter(
                (p) => p.sourcePdfId === pdf.id
              );
              const isExpanded = expandedExtractedPdfId === pdf.id;

              return (
                <article
                  key={pdf.id}
                  className="glass-vault rounded-3xl p-5 sm:p-7 space-y-5"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-purple-600/25 border border-purple-400/40 flex items-center justify-center shrink-0 shadow-[0_0_25px_rgba(168,85,247,0.3)]">
                        <FileText className="w-7 h-7 text-fuchsia-300" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                            {pdf.title}
                          </h2>
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-[11px] font-mono text-purple-200">
                            {pdf.pageCount} Pages
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/30 text-[11px] font-mono text-fuchsia-200">
                            {formatBytes(pdf.sizeBytes)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono text-emerald-200">
                            {linkedPhotos.length} Extracted Images
                          </span>
                        </div>
                        <p className="text-sm text-purple-200/80 max-w-3xl">
                          {pdf.description}
                        </p>
                        <p className="text-xs font-mono text-purple-300/60">
                          Original file: {pdf.originalFilename}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewPdf(pdf)}
                        className="btn-luxury-purple rounded-xl px-4 py-2.5 text-xs font-display font-semibold uppercase tracking-wider text-white inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        Preview PDF
                      </button>
                      <a
                        href={`/api/pdfs/${pdf.id}?download=1`}
                        className="glass-panel rounded-xl px-4 py-2.5 text-xs font-medium text-purple-100 hover:bg-purple-500/20 inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4 text-fuchsia-300" />
                        Download PDF
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExtractedPdfId(isExpanded ? null : pdf.id)
                        }
                        className="glass-panel rounded-xl px-4 py-2.5 text-xs font-medium text-purple-100 hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Images className="w-4 h-4 text-purple-300" />
                        {isExpanded
                          ? "Hide Extracted Images"
                          : `View All ${linkedPhotos.length} Images`}
                      </button>
                    </div>
                  </div>

                  {/* Preserved PDF Text / Banner Notes */}
                  {pdf.extractedText && (
                    <div className="rounded-2xl bg-black/40 border border-purple-400/20 p-4 space-y-1.5">
                      <p className="text-[11px] font-mono uppercase tracking-widest text-fuchsia-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Preserved PDF Text & Visual Transcript Notes
                      </p>
                      <p className="text-xs sm:text-sm text-purple-100/85 leading-relaxed whitespace-pre-line">
                        {pdf.extractedText}
                      </p>
                    </div>
                  )}

                  {/* Extracted Full-Quality Images Grid */}
                  {isExpanded && linkedPhotos.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <p className="text-xs font-mono uppercase tracking-widest text-purple-200/80">
                        All {linkedPhotos.length} Full-Quality Images Extracted
                        From This PDF
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
                        {linkedPhotos.map((photo, idx) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => {
                              setLightboxPhotos(linkedPhotos);
                              setLightboxIdx(idx);
                            }}
                            className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-black/50 border border-purple-400/20 hover:border-fuchsia-400/70 transition-all cursor-pointer text-left"
                          >
                            <img
                              src={`/api/media/${photo.id}`}
                              alt={photo.title}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-80" />
                            <div className="absolute bottom-1.5 left-1.5 right-1.5">
                              <p className="text-[10px] font-mono text-purple-200">
                                P{photo.sourcePages.join(",")}
                              </p>
                              <p className="text-[11px] text-white line-clamp-1 font-medium">
                                {photo.title}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Authenticated PDF Preview Modal */}
      {previewPdf && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex flex-col p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={previewPdf.title}
        >
          <div className="mx-auto w-full max-w-6xl flex-1 glass-vault rounded-3xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-purple-400/20 bg-black/50">
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  {previewPdf.title}
                </h3>
                <p className="text-xs font-mono text-purple-300/70">
                  {previewPdf.pageCount} pages •{" "}
                  {formatBytes(previewPdf.sizeBytes)} • Authenticated Stream
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/pdfs/${previewPdf.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-400/25 text-xs text-purple-100 inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  New Tab
                </a>
                <a
                  href={`/api/pdfs/${previewPdf.id}?download=1`}
                  className="btn-luxury-purple px-3.5 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPdf(null)}
                  aria-label="Close PDF preview"
                  className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-neutral-950">
              <iframe
                src={`/api/pdfs/${previewPdf.id}`}
                title={previewPdf.title}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox for extracted PDF images */}
      {lightboxIdx !== null && lightboxPhotos.length > 0 && (
        <PhotoLightbox
          photos={lightboxPhotos}
          initialIndex={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </div>
  );
}
