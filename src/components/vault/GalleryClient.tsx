"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FolderPlus,
  ImagePlus,
  Search,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import type { Album, Category, PhotoItem } from "@/lib/types";
import { PrivateWorldScene } from "@/components/three/PrivateWorldScene";
import { PhotoLightbox } from "./PhotoLightbox";

interface GalleryClientProps {
  initialCategories: Category[];
  initialAlbums: Album[];
  initialPhotos: PhotoItem[];
  initialAlbumFilter?: string;
  initialCategoryFilter?: string;
}

function MasonryPhotoCard({
  photo,
  albumName,
  categoryName,
  onOpen,
  onDelete,
}: {
  photo: PhotoItem;
  albumName?: string;
  categoryName?: string;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 8).toFixed(2)),
      ry: Number((x * 8).toFixed(2)),
    });
  };

  return (
    <div
      className="break-inside-avoid mb-4"
      style={{ perspective: "1000px" }}
    >
      <div
        onPointerMove={handleMove}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 0.2s ease-out",
        }}
        className="group relative rounded-2xl overflow-hidden glass-panel hover:border-fuchsia-400/55 hover:shadow-[0_20px_55px_rgba(168,85,247,0.3)]"
      >
        <div
          onClick={onOpen}
          className="relative cursor-pointer overflow-hidden bg-black/50"
        >
          <img
            src={`/api/media/${photo.id}`}
            alt={photo.title}
            loading="lazy"
            className="w-full h-auto block transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              aria-label={`Zoom ${photo.title}`}
              className="p-2 rounded-xl bg-black/65 backdrop-blur-md border border-purple-400/30 text-white hover:bg-purple-600/60 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label={`Delete ${photo.title}`}
              className="p-2 rounded-xl bg-black/65 backdrop-blur-md border border-rose-400/35 text-rose-200 hover:bg-rose-600/70 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-fuchsia-300/85">
            <span className="truncate">{categoryName || "Personal"}</span>
            {photo.sourcePages.length > 0 && (
              <span className="text-purple-300/65 shrink-0">
                P{photo.sourcePages[0]}
              </span>
            )}
          </div>
          <h3
            onClick={onOpen}
            className="font-display text-sm font-semibold text-white cursor-pointer hover:text-purple-200 transition-colors"
          >
            {photo.title}
          </h3>
          {albumName && (
            <p className="text-[11px] text-purple-200/60 truncate">
              {albumName}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function GalleryClient({
  initialCategories,
  initialAlbums,
  initialPhotos,
  initialAlbumFilter = "all",
  initialCategoryFilter = "all",
}: GalleryClientProps) {
  const router = useRouter();
  const [categories] = useState<Category[]>(initialCategories);
  const [albums, setAlbums] = useState<Album[]>(initialAlbums);
  const [photos, setPhotos] = useState<PhotoItem[]>(initialPhotos);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    initialCategoryFilter
  );
  const [selectedAlbum, setSelectedAlbum] = useState(initialAlbumFilter);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Quick Upload & Create Album Modals
  const [showUpload, setShowUpload] = useState(false);
  const [showCreateAlbum, setShowCreateAlbum] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadAlbumId, setUploadAlbumId] = useState(
    initialAlbums[0]?.id ?? ""
  );
  const [uploadCategoryId, setUploadCategoryId] = useState(
    initialCategories[0]?.id ?? ""
  );
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadTags, setUploadTags] = useState("");
  const [uploading, setUploading] = useState(false);

  const [newAlbumName, setNewAlbumName] = useState("");
  const [newAlbumDesc, setNewAlbumDesc] = useState("");
  const [newAlbumCatId, setNewAlbumCatId] = useState(
    initialCategories[0]?.id ?? ""
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const albumMap = useMemo(
    () => new Map(albums.map((a) => [a.id, a])),
    [albums]
  );

  const filteredPhotos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      if (selectedCategory !== "all" && p.categoryId !== selectedCategory) {
        return false;
      }
      if (selectedAlbum !== "all" && p.albumId !== selectedAlbum) {
        return false;
      }
      if (!q) return true;
      const alb = albumMap.get(p.albumId)?.name.toLowerCase() ?? "";
      const cat = categoryMap.get(p.categoryId)?.name.toLowerCase() ?? "";
      return (
        p.title.toLowerCase().includes(q) ||
        p.caption.toLowerCase().includes(q) ||
        alb.includes(q) ||
        cat.includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.sourcePages.some((pg) => `page ${pg}`.includes(q) || `p${pg}`.includes(q))
      );
    });
  }, [albumMap, categoryMap, photos, search, selectedAlbum, selectedCategory]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0 || uploading) return;
    setUploading(true);
    setStatusMessage(null);

    try {
      const fd = new FormData();
      for (const f of uploadFiles) fd.append("files", f);
      fd.append("albumId", uploadAlbumId);
      fd.append("categoryId", uploadCategoryId);
      fd.append("titlePrefix", uploadTitle);
      fd.append("tags", uploadTags);

      const res = await fetch("/api/admin/photos", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        photos?: PhotoItem[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.photos) {
        setStatusMessage(data.error || "Upload failed");
      } else {
        setPhotos((prev) => [...data.photos!, ...prev]);
        setShowUpload(false);
        setUploadFiles([]);
        setUploadTitle("");
        setUploadTags("");
        setStatusMessage(`Uploaded ${data.photos.length} photograph(s) to vault.`);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbumName.trim()) return;
    const res = await fetch("/api/admin/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newAlbumName,
        description: newAlbumDesc,
        categoryId: newAlbumCatId,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; album?: Album };
    if (res.ok && data.album) {
      setAlbums((prev) => [...prev, data.album!]);
      setSelectedAlbum(data.album.id);
      setNewAlbumName("");
      setNewAlbumDesc("");
      setShowCreateAlbum(false);
      setStatusMessage(`Created album "${data.album.name}".`);
    }
  };

  const handleDeletePhoto = async (photo: PhotoItem) => {
    if (!window.confirm(`Delete "${photo.title}" permanently from the vault?`)) {
      return;
    }
    const res = await fetch(`/api/admin/photos/${photo.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      setStatusMessage(`Deleted "${photo.title}".`);
    }
  };

  return (
    <div className="relative min-h-screen pb-20">
      <PrivateWorldScene />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-8">
        {/* Header & Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-fuchsia-300/85 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              HIGH-RESOLUTION MASONRY ARCHIVE
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white neon-text-glow">
              Personal Photo Gallery
            </h1>
            <p className="text-sm text-purple-200/75 mt-1">
              Showing {filteredPhotos.length} of {photos.length} private photographs
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateAlbum(true)}
              className="glass-panel rounded-xl px-4 py-2.5 text-xs font-medium text-purple-100 hover:bg-purple-500/20 inline-flex items-center gap-2 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-fuchsia-300" />
              New Album
            </button>
            <button
              type="button"
              onClick={() => setShowUpload(true)}
              className="btn-luxury-purple rounded-xl px-4 py-2.5 text-xs font-display font-semibold uppercase tracking-wider text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              Upload Photos
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="glass-panel rounded-xl px-4 py-3 text-xs text-purple-100 flex items-center justify-between">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="p-1 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search & Filters */}
        <div className="glass-vault rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 relative">
              <Search className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search memories by title, album, category, tags, or PDF page..."
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 focus:border-fuchsia-400/70 focus:outline-none pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-purple-300/40"
              />
            </div>

            <div className="md:col-span-5">
              <select
                value={selectedAlbum}
                onChange={(e) => setSelectedAlbum(e.target.value)}
                aria-label="Filter by album"
                className="w-full rounded-xl bg-black/55 border border-purple-400/25 focus:border-fuchsia-400/70 focus:outline-none px-3.5 py-2.5 text-sm text-white"
              >
                <option value="all">All Albums ({albums.length})</option>
                {albums.map((alb) => (
                  <option key={alb.id} value={alb.id}>
                    {alb.name} (
                    {photos.filter((p) => p.albumId === alb.id).length})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-purple-500/35 text-white border border-purple-300/60"
                  : "bg-white/5 text-purple-200/75 border border-purple-400/15 hover:bg-white/10"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-purple-500/35 text-white border border-purple-300/60"
                    : "bg-white/5 text-purple-200/75 border border-purple-400/15 hover:bg-white/10"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Masonry Layout */}
        {filteredPhotos.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
            <p className="font-display text-lg text-white">
              No photographs match your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
                setSelectedAlbum("all");
              }}
              className="px-4 py-2 rounded-xl bg-purple-500/25 border border-purple-400/35 text-xs text-purple-100 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
            {filteredPhotos.map((photo, idx) => (
              <MasonryPhotoCard
                key={photo.id}
                photo={photo}
                albumName={albumMap.get(photo.albumId)?.name}
                categoryName={categoryMap.get(photo.categoryId)?.name}
                onOpen={() => setLightboxIndex(idx)}
                onDelete={() => handleDeletePhoto(photo)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={filteredPhotos}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {/* Quick Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleUploadSubmit}
            className="glass-vault rounded-3xl p-6 w-full max-w-lg space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                Upload Personal Photos
              </h2>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-purple-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="file"
              accept="image/*"
              multiple
              required
              onChange={(e) =>
                setUploadFiles(Array.from(e.target.files ?? []))
              }
              className="w-full rounded-xl bg-black/45 border border-dashed border-purple-400/40 p-4 text-xs text-purple-200 file:mr-3 file:rounded-lg file:border-0 file:bg-purple-600/40 file:px-3 file:py-1.5 file:text-white"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={uploadAlbumId}
                onChange={(e) => setUploadAlbumId(e.target.value)}
                className="rounded-xl bg-black/55 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
              >
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>
                    Album: {a.name}
                  </option>
                ))}
              </select>
              <select
                value={uploadCategoryId}
                onChange={(e) => setUploadCategoryId(e.target.value)}
                className="rounded-xl bg-black/55 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Category: {c.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Optional title prefix (defaults to filename)"
              className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              value={uploadTags}
              onChange={(e) => setUploadTags(e.target.value)}
              placeholder="Comma-separated tags (e.g. friends, trip, 2026)"
              className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
            />

            <button
              type="submit"
              disabled={uploading || uploadFiles.length === 0}
              className="btn-luxury-purple w-full rounded-xl py-3 text-xs font-display font-semibold uppercase tracking-widest text-white cursor-pointer disabled:opacity-60"
            >
              {uploading
                ? "Encrypting & Uploading..."
                : `Upload ${uploadFiles.length || ""} Photo(s)`}
            </button>
          </form>
        </div>
      )}

      {/* Quick Create Album Modal */}
      {showCreateAlbum && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAlbum}
            className="glass-vault rounded-3xl p-6 w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                Create Photo Album
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateAlbum(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-purple-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newAlbumName}
              onChange={(e) => setNewAlbumName(e.target.value)}
              placeholder="Album Name"
              className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
            />
            <textarea
              value={newAlbumDesc}
              onChange={(e) => setNewAlbumDesc(e.target.value)}
              placeholder="Album description"
              rows={2}
              className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
            />
            <select
              value={newAlbumCatId}
              onChange={(e) => setNewAlbumCatId(e.target.value)}
              className="w-full rounded-xl bg-black/55 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Category: {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="btn-luxury-purple w-full rounded-xl py-3 text-xs font-display font-semibold uppercase tracking-widest text-white cursor-pointer"
            >
              Create Album
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
