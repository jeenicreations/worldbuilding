"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import gsap from "gsap";
import {
  ArrowRight,
  FileText,
  FolderHeart,
  Images,
  LockKeyhole,
  Settings,
  Sparkles,
} from "lucide-react";
import type {
  Album,
  Category,
  PdfDocumentItem,
  PhotoItem,
  SiteSettings,
} from "@/lib/types";
import { PrivateWorldScene } from "@/components/three/PrivateWorldScene";
import { PhotoLightbox } from "./PhotoLightbox";

interface PrivateDashboardClientProps {
  username: string;
  settings: SiteSettings;
  categories: Category[];
  albums: Album[];
  photos: PhotoItem[];
  pdfs: PdfDocumentItem[];
}

export function PrivateDashboardClient({
  username,
  settings,
  categories,
  albums,
  photos,
  pdfs,
}: PrivateDashboardClientProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const featuredPhotos = settings.featuredPhotoIds
    .map((id) => photos.find((p) => p.id === id))
    .filter((p): p is PhotoItem => Boolean(p));

  const showcasePhotos =
    featuredPhotos.length > 0 ? featuredPhotos : photos.slice(0, 8);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (showcasePhotos.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % showcasePhotos.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [showcasePhotos.length]);

  const currentHeroPhoto = showcasePhotos[activeSlide] ?? showcasePhotos[0];

  return (
    <div ref={heroRef} className="relative min-h-screen pb-20">
      <PrivateWorldScene />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-16">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/15 border border-purple-400/30 text-xs font-mono uppercase tracking-[0.2em] text-purple-200">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
              AUTHENTICATED VAULT • WELCOME, {username}
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-white neon-text-glow">
              {settings.heroHeading}
            </h1>

            <p className="hero-stagger text-lg sm:text-xl font-medium text-purple-200/90">
              {settings.heroSubtitle}
            </p>

            <p className="hero-stagger text-sm sm:text-base text-purple-200/70 max-w-2xl leading-relaxed">
              {settings.welcomeMessage}
            </p>

            {/* Quick Action Buttons */}
            <div className="hero-stagger flex flex-wrap gap-3 pt-2">
              <Link
                href="/gallery"
                className="btn-luxury-purple rounded-xl px-6 py-3.5 text-xs sm:text-sm font-display font-semibold tracking-[0.14em] uppercase text-white inline-flex items-center gap-2.5"
              >
                <Images className="w-4 h-4" />
                Explore Photo Gallery
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/pdfs"
                className="glass-panel rounded-xl px-5 py-3.5 text-xs sm:text-sm font-medium text-purple-100 hover:bg-purple-500/20 hover:border-purple-400/45 transition-all inline-flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-fuchsia-300" />
                Private PDF Documents
              </Link>
              <Link
                href="/admin"
                className="glass-panel rounded-xl px-5 py-3.5 text-xs sm:text-sm font-medium text-purple-200/85 hover:text-white hover:bg-white/10 transition-all inline-flex items-center gap-2"
              >
                <Settings className="w-4 h-4 text-purple-300" />
                Admin Controls
              </Link>
            </div>

            {/* Telemetry Stats */}
            <div className="hero-stagger grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[
                { label: "Personal Photos", value: photos.length },
                { label: "Curated Albums", value: albums.length },
                { label: "Categories", value: categories.length },
                { label: "Private PDFs", value: pdfs.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass-panel rounded-2xl px-4 py-3.5"
                >
                  <p className="font-display text-2xl font-bold text-white">
                    {stat.value}
                  </p>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-purple-300/70 mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3D Personal Photo Showcase Frame */}
          <div className="lg:col-span-5 hero-stagger">
            {currentHeroPhoto ? (
              <div
                className="relative group"
                style={{ perspective: "1200px" }}
              >
                <motion.div
                  key={currentHeroPhoto.id}
                  initial={{ opacity: 0, rotateY: -8, scale: 0.96 }}
                  animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  onClick={() => setLightboxIndex(activeSlide)}
                  className="glass-vault rounded-3xl p-3 cursor-pointer transition-transform duration-500 group-hover:rotate-y-3 group-hover:-translate-y-1.5"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black/50">
                    <img
                      src={`/api/media/${currentHeroPhoto.id}`}
                      alt={currentHeroPhoto.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-purple-400/30 text-[10px] font-mono uppercase tracking-widest text-purple-200 flex items-center gap-1.5">
                      <LockKeyhole className="w-3 h-3 text-fuchsia-300" />
                      FEATURED MEMORY {activeSlide + 1}/{showcasePhotos.length}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="font-display text-lg font-semibold text-white">
                        {currentHeroPhoto.title}
                      </p>
                      <p className="text-xs text-purple-200/80 line-clamp-2 mt-1">
                        {currentHeroPhoto.caption}
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* Thumbnail Selector Strip */}
                <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
                  {showcasePhotos.slice(0, 8).map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`View featured memory ${photo.title}`}
                      className={`w-10 h-10 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                        idx === activeSlide
                          ? "border-fuchsia-400 scale-110 shadow-[0_0_16px_rgba(232,121,249,0.5)]"
                          : "border-purple-400/20 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={`/api/media/${photo.id}`}
                        alt={photo.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="glass-vault rounded-3xl p-10 text-center text-purple-200/70">
                Upload photographs in the Admin Dashboard to feature them here.
              </div>
            )}
          </div>
        </section>

        {/* CURATED ALBUMS SECTION */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.22em] text-fuchsia-300/85">
                MEMORY COLLECTIONS
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Private Photo Albums
              </h2>
            </div>
            <Link
              href="/gallery"
              className="text-xs font-mono uppercase tracking-widest text-purple-200 hover:text-white inline-flex items-center gap-1.5"
            >
              View All {photos.length} Photos
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {albums.map((album) => {
              const albumPhotos = photos.filter((p) => p.albumId === album.id);
              const cover =
                photos.find((p) => p.id === album.coverPhotoId) ||
                albumPhotos[0];
              const category = categories.find(
                (c) => c.id === album.categoryId
              );

              return (
                <Link
                  key={album.id}
                  href={`/gallery?album=${encodeURIComponent(album.id)}`}
                  className="group glass-panel rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-purple-400/45 hover:shadow-[0_18px_45px_rgba(147,51,234,0.28)] flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-black/50 overflow-hidden">
                    {cover ? (
                      <img
                        src={`/api/media/${cover.id}`}
                        alt={album.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-purple-300/40">
                        <FolderHeart className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-purple-400/30 text-[10px] font-mono text-purple-100">
                      {albumPhotos.length} photos
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      {category && (
                        <span className="text-[10px] font-mono uppercase tracking-widest text-fuchsia-300/85">
                          {category.name}
                        </span>
                      )}
                      <h3 className="font-display text-base font-semibold text-white mt-0.5 group-hover:text-purple-200 transition-colors">
                        {album.name}
                      </h3>
                      <p className="text-xs text-purple-200/65 line-clamp-2 mt-1">
                        {album.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* RECENT / HIGHLIGHT MEMORIES STRIP */}
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.22em] text-purple-300/85">
                HIGH-RESOLUTION ARCHIVE
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Curated Moments
              </h2>
            </div>
            <Link
              href="/pdfs"
              className="text-xs font-mono uppercase tracking-widest text-purple-200 hover:text-white inline-flex items-center gap-1.5"
            >
              Open Original PDF
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {showcasePhotos.slice(0, 6).map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden glass-panel cursor-pointer text-left"
              >
                <img
                  src={`/api/media/${photo.id}`}
                  alt={photo.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-108"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5">
                  <p className="text-xs font-medium text-white line-clamp-1">
                    {photo.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={showcasePhotos}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
