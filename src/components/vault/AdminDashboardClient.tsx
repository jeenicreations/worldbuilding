"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Edit3,
  FilePlus,
  FileText,
  FolderHeart,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  Plus,
  Save,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type {
  Album,
  Category,
  PdfDocumentItem,
  PhotoItem,
  SiteSettings,
} from "@/lib/types";
import { PrivateWorldScene } from "@/components/three/PrivateWorldScene";

interface AdminDashboardClientProps {
  username: string;
  initialSettings: SiteSettings;
  initialCategories: Category[];
  initialAlbums: Album[];
  initialPhotos: PhotoItem[];
  initialPdfs: PdfDocumentItem[];
}

type AdminTab = "photos" | "albums" | "pdfs" | "content" | "security";

export function AdminDashboardClient({
  username: initialUsername,
  initialSettings,
  initialCategories,
  initialAlbums,
  initialPhotos,
  initialPdfs,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("photos");
  const [currentUsername, setCurrentUsername] = useState(initialUsername);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [albums, setAlbums] = useState<Album[]>(initialAlbums);
  const [photos, setPhotos] = useState<PhotoItem[]>(initialPhotos);
  const [pdfs, setPdfs] = useState<PdfDocumentItem[]>(initialPdfs);

  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
  };

  // --- Photos Upload & Management ---
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoAlbumId, setPhotoAlbumId] = useState(
    initialAlbums[0]?.id ?? ""
  );
  const [photoCategoryId, setPhotoCategoryId] = useState(
    initialCategories[0]?.id ?? ""
  );
  const [photoTitlePrefix, setPhotoTitlePrefix] = useState("");
  const [photoTags, setPhotoTags] = useState("");
  const [photoFeatured, setPhotoFeatured] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoSearch, setPhotoSearch] = useState("");
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editPhotoTitle, setEditPhotoTitle] = useState("");

  // --- Albums & Categories ---
  const [newAlbumName, setNewAlbumName] = useState("");
  const [newAlbumDesc, setNewAlbumDesc] = useState("");
  const [newAlbumCatId, setNewAlbumCatId] = useState(
    initialCategories[0]?.id ?? ""
  );
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [editAlbumName, setEditAlbumName] = useState("");
  const [editAlbumDesc, setEditAlbumDesc] = useState("");

  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatColor, setNewCatColor] = useState("#a855f7");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState("");

  // --- PDF Upload ---
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfDesc, setPdfDesc] = useState("");
  const [pdfExtractImages, setPdfExtractImages] = useState(true);
  const [pdfTargetAlbumId, setPdfTargetAlbumId] = useState(
    initialAlbums[0]?.id ?? ""
  );
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // --- Site Content ---
  const [savingSettings, setSavingSettings] = useState(false);

  // --- Credentials ---
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState(initialUsername);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingCreds, setSavingCreds] = useState(false);

  const handlePhotoUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photoFiles.length === 0 || uploadingPhotos) return;
    setUploadingPhotos(true);
    try {
      const fd = new FormData();
      for (const f of photoFiles) fd.append("files", f);
      fd.append("albumId", photoAlbumId);
      fd.append("categoryId", photoCategoryId);
      fd.append("titlePrefix", photoTitlePrefix);
      fd.append("tags", photoTags);
      fd.append("isFeatured", String(photoFeatured));

      const res = await fetch("/api/admin/photos", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        photos?: PhotoItem[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.photos) {
        notify("err", data.error || "Failed to upload photos.");
      } else {
        setPhotos((prev) => [...data.photos!, ...prev]);
        setPhotoFiles([]);
        setPhotoTitlePrefix("");
        setPhotoTags("");
        notify("ok", `Uploaded ${data.photos.length} photo(s) securely.`);
        router.refresh();
      }
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleToggleFeatured = async (photo: PhotoItem) => {
    const next = !photo.isFeatured;
    const res = await fetch(`/api/admin/photos/${photo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFeatured: next }),
    });
    if (res.ok) {
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, isFeatured: next } : p))
      );
      setSettings((prev) => ({
        ...prev,
        featuredPhotoIds: next
          ? [...prev.featuredPhotoIds, photo.id]
          : prev.featuredPhotoIds.filter((id) => id !== photo.id),
      }));
    }
  };

  const handleRenamePhoto = async (id: string) => {
    if (!editPhotoTitle.trim()) return;
    const res = await fetch(`/api/admin/photos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editPhotoTitle }),
    });
    if (res.ok) {
      setPhotos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, title: editPhotoTitle.trim() } : p))
      );
      setEditingPhotoId(null);
      notify("ok", "Photo title updated.");
    }
  };

  const handleDeletePhoto = async (photo: PhotoItem) => {
    if (!window.confirm(`Delete "${photo.title}" permanently?`)) return;
    const res = await fetch(`/api/admin/photos/${photo.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      notify("ok", `Deleted "${photo.title}".`);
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
    const data = (await res.json()) as { ok?: boolean; album?: Album; error?: string };
    if (res.ok && data.album) {
      setAlbums((prev) => [...prev, data.album!]);
      setNewAlbumName("");
      setNewAlbumDesc("");
      notify("ok", `Album "${data.album.name}" created.`);
    } else {
      notify("err", data.error || "Could not create album.");
    }
  };

  const handleSaveAlbum = async (id: string) => {
    const res = await fetch(`/api/admin/albums/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editAlbumName,
        description: editAlbumDesc,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; album?: Album; error?: string };
    if (res.ok && data.album) {
      setAlbums((prev) => prev.map((a) => (a.id === id ? data.album! : a)));
      setEditingAlbumId(null);
      notify("ok", `Album "${data.album.name}" updated.`);
    } else {
      notify("err", data.error || "Could not update album.");
    }
  };

  const handleDeleteAlbum = async (album: Album) => {
    if (
      !window.confirm(
        `Delete album "${album.name}"? Its photos will be moved to the primary album.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/albums/${album.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      setAlbums((prev) => prev.filter((a) => a.id !== album.id));
      notify("ok", `Album "${album.name}" deleted.`);
    } else {
      notify("err", data.error || "Could not delete album.");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCatName,
        description: newCatDesc,
        accentColor: newCatColor,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      category?: Category;
      error?: string;
    };
    if (res.ok && data.category) {
      setCategories((prev) => [...prev, data.category!]);
      setNewCatName("");
      setNewCatDesc("");
      notify("ok", `Category "${data.category.name}" created.`);
    } else {
      notify("err", data.error || "Could not create category.");
    }
  };

  const handleRenameCategory = async (id: string) => {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editCatName }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      category?: Category;
      error?: string;
    };
    if (res.ok && data.category) {
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? data.category! : c))
      );
      setEditingCatId(null);
      notify("ok", `Category updated.`);
    } else {
      notify("err", data.error || "Could not update category.");
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      notify("ok", `Category "${cat.name}" deleted.`);
    } else {
      notify("err", data.error || "Could not delete category.");
    }
  };

  const handlePdfUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile || uploadingPdf) return;
    setUploadingPdf(true);
    try {
      const fd = new FormData();
      fd.append("file", pdfFile);
      fd.append("title", pdfTitle);
      fd.append("description", pdfDesc);
      fd.append("extractImages", String(pdfExtractImages));
      fd.append("albumId", pdfTargetAlbumId);

      const res = await fetch("/api/admin/pdfs", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        pdf?: PdfDocumentItem;
        extractedPhotosCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.pdf) {
        notify("err", data.error || "PDF upload failed.");
      } else {
        setPdfs((prev) => [data.pdf!, ...prev]);
        setPdfFile(null);
        setPdfTitle("");
        setPdfDesc("");
        notify(
          "ok",
          `Uploaded PDF "${data.pdf.title}" and extracted ${
            data.extractedPhotosCount ?? 0
          } image(s).`
        );
        router.refresh();
      }
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleDeletePdf = async (pdf: PdfDocumentItem) => {
    if (!window.confirm(`Delete private PDF "${pdf.title}"?`)) return;
    const res = await fetch(`/api/admin/pdfs/${pdf.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPdfs((prev) => prev.filter((p) => p.id !== pdf.id));
      notify("ok", `Deleted PDF "${pdf.title}".`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: SiteSettings;
        error?: string;
      };
      if (res.ok && data.settings) {
        setSettings(data.settings);
        notify("ok", "Website content & featured settings saved.");
        router.refresh();
      } else {
        notify("err", data.error || "Failed to save settings.");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      notify("err", "New password and confirmation do not match.");
      return;
    }
    setSavingCreds(true);
    try {
      const res = await fetch("/api/admin/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newUsername,
          newPassword: newPassword || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        username?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        notify("err", data.error || "Failed to update credentials.");
      } else {
        setCurrentUsername(data.username || newUsername);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        notify(
          "ok",
          "Vault credentials updated and session cookie rotated securely."
        );
        router.refresh();
      }
    } finally {
      setSavingCreds(false);
    }
  };

  const visiblePhotos = photos.filter((p) =>
    photoSearch.trim()
      ? p.title.toLowerCase().includes(photoSearch.toLowerCase()) ||
        p.caption.toLowerCase().includes(photoSearch.toLowerCase())
      : true
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof ImagePlus }> = [
    { id: "photos", label: "Photos", icon: ImagePlus },
    { id: "albums", label: "Albums & Categories", icon: FolderHeart },
    { id: "pdfs", label: "Private PDFs", icon: FileText },
    { id: "content", label: "Website Content", icon: LayoutTemplate },
    { id: "security", label: "Security & Login", icon: KeyRound },
  ];

  return (
    <div className="relative min-h-screen pb-20">
      <PrivateWorldScene />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-fuchsia-300/85 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              ADMIN COMMAND CENTER • {currentUsername}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white neon-text-glow">
              Vault Administration
            </h1>
          </div>
        </div>

        {toast && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between border ${
              toast.type === "ok"
                ? "bg-emerald-950/60 border-emerald-400/40 text-emerald-100"
                : "bg-rose-950/60 border-rose-400/40 text-rose-100"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Bar */}
        <div className="flex items-center gap-2 flex-wrap glass-panel rounded-2xl p-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? "btn-luxury-purple text-white"
                    : "text-purple-200/75 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PHOTOS */}
        {tab === "photos" && (
          <div className="space-y-6">
            <form
              onSubmit={handlePhotoUpload}
              className="glass-vault rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-fuchsia-300" />
                Upload Multiple Photographs
              </h2>
              <input
                type="file"
                accept="image/*"
                multiple
                required
                onChange={(e) =>
                  setPhotoFiles(Array.from(e.target.files ?? []))
                }
                className="w-full rounded-xl bg-black/45 border border-dashed border-purple-400/40 p-4 text-xs text-purple-200 file:mr-3 file:rounded-lg file:border-0 file:bg-purple-600/40 file:px-3 file:py-1.5 file:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={photoAlbumId}
                  onChange={(e) => setPhotoAlbumId(e.target.value)}
                  className="rounded-xl bg-black/55 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
                >
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      Album: {a.name}
                    </option>
                  ))}
                </select>
                <select
                  value={photoCategoryId}
                  onChange={(e) => setPhotoCategoryId(e.target.value)}
                  className="rounded-xl bg-black/55 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Category: {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={photoTitlePrefix}
                  onChange={(e) => setPhotoTitlePrefix(e.target.value)}
                  placeholder="Title prefix (optional)"
                  className="rounded-xl bg-black/45 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={photoTags}
                  onChange={(e) => setPhotoTags(e.target.value)}
                  placeholder="Tags (comma-separated)"
                  className="rounded-xl bg-black/45 border border-purple-400/25 px-3 py-2.5 text-xs text-white"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-purple-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={photoFeatured}
                    onChange={(e) => setPhotoFeatured(e.target.checked)}
                    className="accent-purple-500"
                  />
                  Feature on Private Homepage 3D Hero
                </label>
                <button
                  type="submit"
                  disabled={uploadingPhotos || photoFiles.length === 0}
                  className="btn-luxury-purple rounded-xl px-5 py-2.5 text-xs font-display font-semibold uppercase tracking-wider text-white cursor-pointer disabled:opacity-60"
                >
                  {uploadingPhotos
                    ? "Uploading..."
                    : `Upload ${photoFiles.length || ""} Photo(s)`}
                </button>
              </div>
            </form>

            {/* Manage Existing Photos */}
            <div className="glass-vault rounded-3xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-white">
                  Manage Vault Photos ({photos.length})
                </h2>
                <input
                  type="search"
                  value={photoSearch}
                  onChange={(e) => setPhotoSearch(e.target.value)}
                  placeholder="Filter photos..."
                  className="rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2 text-xs text-white w-full sm:w-64"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
                {visiblePhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="glass-panel rounded-2xl p-3 flex items-center gap-3"
                  >
                    <img
                      src={`/api/media/${photo.id}`}
                      alt={photo.title}
                      loading="lazy"
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-black/60"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      {editingPhotoId === photo.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editPhotoTitle}
                            onChange={(e) => setEditPhotoTitle(e.target.value)}
                            className="w-full rounded-lg bg-black/60 border border-purple-400/40 px-2 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenamePhoto(photo.id)}
                            className="p-1.5 rounded-lg bg-emerald-500/25 text-emerald-200 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-white truncate">
                          {photo.title}
                        </p>
                      )}
                      <p className="text-[10px] font-mono text-purple-300/65">
                        {photo.width}×{photo.height} •{" "}
                        {albums.find((a) => a.id === photo.albumId)?.name}
                      </p>
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(photo)}
                          title="Toggle featured on homepage"
                          className={`p-1.5 rounded-lg border text-[10px] cursor-pointer ${
                            photo.isFeatured
                              ? "bg-amber-500/25 border-amber-400/45 text-amber-200"
                              : "bg-white/5 border-purple-400/20 text-purple-300/60"
                          }`}
                        >
                          <Star className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPhotoId(photo.id);
                            setEditPhotoTitle(photo.title);
                          }}
                          title="Rename photo"
                          className="p-1.5 rounded-lg bg-white/5 border border-purple-400/20 text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo)}
                          title="Delete photo"
                          className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 hover:bg-rose-500/35 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ALBUMS & CATEGORIES */}
        {tab === "albums" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Albums */}
            <div className="glass-vault rounded-3xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <FolderHeart className="w-5 h-5 text-fuchsia-300" />
                Photo Albums ({albums.length})
              </h2>

              <form onSubmit={handleCreateAlbum} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newAlbumName}
                  onChange={(e) => setNewAlbumName(e.target.value)}
                  placeholder="New album name"
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={newAlbumDesc}
                  onChange={(e) => setNewAlbumDesc(e.target.value)}
                  placeholder="Album description"
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
                />
                <div className="flex gap-2">
                  <select
                    value={newAlbumCatId}
                    onChange={(e) => setNewAlbumCatId(e.target.value)}
                    className="flex-1 rounded-xl bg-black/55 border border-purple-400/25 px-3 py-2 text-xs text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="btn-luxury-purple rounded-xl px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {albums.map((alb) => (
                  <div
                    key={alb.id}
                    className="glass-panel rounded-2xl p-3.5 space-y-2"
                  >
                    {editingAlbumId === alb.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editAlbumName}
                          onChange={(e) => setEditAlbumName(e.target.value)}
                          className="w-full rounded-lg bg-black/60 border border-purple-400/40 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={editAlbumDesc}
                          onChange={(e) => setEditAlbumDesc(e.target.value)}
                          className="w-full rounded-lg bg-black/60 border border-purple-400/40 px-3 py-1.5 text-xs text-white"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveAlbum(alb.id)}
                            className="px-3 py-1 rounded-lg bg-emerald-500/25 text-xs text-emerald-100 cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingAlbumId(null)}
                            className="px-3 py-1 rounded-lg bg-white/10 text-xs text-purple-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-sm font-semibold text-white">
                            {alb.name}
                          </p>
                          <p className="text-xs text-purple-200/65">
                            {alb.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAlbumId(alb.id);
                              setEditAlbumName(alb.name);
                              setEditAlbumDesc(alb.description);
                            }}
                            aria-label={`Edit album ${alb.name}`}
                            className="p-1.5 rounded-lg bg-white/5 border border-purple-400/20 text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAlbum(alb)}
                            aria-label={`Delete album ${alb.name}`}
                            className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 hover:bg-rose-500/35 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div className="glass-vault rounded-3xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-purple-300" />
                Gallery Categories ({categories.length})
              </h2>

              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="New category name"
                    className="flex-1 rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    type="color"
                    value={newCatColor}
                    onChange={(e) => setNewCatColor(e.target.value)}
                    aria-label="Category accent color"
                    className="w-11 h-10 rounded-xl bg-black/45 border border-purple-400/25 p-1 cursor-pointer"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="Category description"
                    className="flex-1 rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="btn-luxury-purple rounded-xl px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="glass-panel rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    {editingCatId === cat.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                          className="flex-1 rounded-lg bg-black/60 border border-purple-400/40 px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameCategory(cat.id)}
                          className="px-3 py-1 rounded-lg bg-emerald-500/25 text-xs text-emerald-100 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.accentColor }}
                        />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-white truncate">
                            {cat.name}
                          </p>
                          <p className="text-[11px] text-purple-200/60 truncate">
                            {cat.description}
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditCatName(cat.name);
                        }}
                        aria-label={`Edit category ${cat.name}`}
                        className="p-1.5 rounded-lg bg-white/5 border border-purple-400/20 text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Delete category ${cat.name}`}
                        className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 hover:bg-rose-500/35 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PRIVATE PDFs */}
        {tab === "pdfs" && (
          <div className="space-y-6">
            <form
              onSubmit={handlePdfUpload}
              className="glass-vault rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <FilePlus className="w-5 h-5 text-fuchsia-300" />
                Upload Private PDF Document
              </h2>
              <input
                type="file"
                accept="application/pdf,.pdf"
                required
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-xl bg-black/45 border border-dashed border-purple-400/40 p-4 text-xs text-purple-200 file:mr-3 file:rounded-lg file:border-0 file:bg-purple-600/40 file:px-3 file:py-1.5 file:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={pdfTitle}
                  onChange={(e) => setPdfTitle(e.target.value)}
                  placeholder="Document Title (optional)"
                  className="rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={pdfTargetAlbumId}
                  onChange={(e) => setPdfTargetAlbumId(e.target.value)}
                  className="rounded-xl bg-black/55 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
                >
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      Extract Images to Album: {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={pdfDesc}
                onChange={(e) => setPdfDesc(e.target.value)}
                placeholder="Document description"
                rows={2}
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-xs text-white"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-purple-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pdfExtractImages}
                    onChange={(e) => setPdfExtractImages(e.target.checked)}
                    className="accent-purple-500"
                  />
                  Automatically extract all embedded images at full quality
                </label>
                <button
                  type="submit"
                  disabled={!pdfFile || uploadingPdf}
                  className="btn-luxury-purple rounded-xl px-5 py-2.5 text-xs font-display font-semibold uppercase tracking-wider text-white cursor-pointer disabled:opacity-60"
                >
                  {uploadingPdf ? "Processing PDF..." : "Upload Private PDF"}
                </button>
              </div>
            </form>

            <div className="glass-vault rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-white">
                Stored Private PDFs ({pdfs.length})
              </h2>
              {pdfs.map((pdf) => (
                <div
                  key={pdf.id}
                  className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-white">
                      {pdf.title}
                    </p>
                    <p className="text-xs text-purple-200/70">
                      {pdf.pageCount} pages • {pdf.extractedPhotoCount} extracted
                      images • {pdf.originalFilename}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/pdfs/${pdf.id}?download=1`}
                      className="px-3 py-1.5 rounded-xl bg-purple-500/20 border border-purple-400/30 text-xs text-purple-100"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeletePdf(pdf)}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/35 text-xs text-rose-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: WEBSITE CONTENT */}
        {tab === "content" && (
          <form
            onSubmit={handleSaveSettings}
            className="glass-vault rounded-3xl p-6 space-y-4 max-w-3xl"
          >
            <h2 className="font-display text-lg font-bold text-white">
              Manage Website Content
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                  Vault Brand Title
                </label>
                <input
                  type="text"
                  value={settings.vaultTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, vaultTitle: e.target.value })
                  }
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                  Vault Subtitle
                </label>
                <input
                  type="text"
                  value={settings.vaultSubtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, vaultSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                Private Homepage Hero Heading
              </label>
              <input
                type="text"
                value={settings.heroHeading}
                onChange={(e) =>
                  setSettings({ ...settings, heroHeading: e.target.value })
                }
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                Hero Subtitle
              </label>
              <input
                type="text"
                value={settings.heroSubtitle}
                onChange={(e) =>
                  setSettings({ ...settings, heroSubtitle: e.target.value })
                }
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                Welcome Message
              </label>
              <textarea
                rows={3}
                value={settings.welcomeMessage}
                onChange={(e) =>
                  setSettings({ ...settings, welcomeMessage: e.target.value })
                }
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="btn-luxury-purple rounded-xl px-5 py-3 text-xs font-display font-semibold uppercase tracking-widest text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingSettings ? "Saving..." : "Save Website Content"}
            </button>
          </form>
        )}

        {/* TAB 5: SECURITY & CREDENTIALS */}
        {tab === "security" && (
          <form
            onSubmit={handleUpdateCredentials}
            className="glass-vault rounded-3xl p-6 space-y-4 max-w-xl"
          >
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-fuchsia-300" />
              Change Admin Username & Password
            </h2>
            <p className="text-xs text-purple-200/75">
              Updating credentials hashes your new password with bcrypt (cost 12)
              and invalidates all older sessions immediately.
            </p>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password to authorize"
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                New Username
              </label>
              <input
                type="text"
                minLength={4}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                New Password (optional if only changing username)
              </label>
              <input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-purple-200/75 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl bg-black/45 border border-purple-400/25 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingCreds}
              className="btn-luxury-purple rounded-xl px-5 py-3 text-xs font-display font-semibold uppercase tracking-widest text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {savingCreds ? "Updating..." : "Update Vault Credentials"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
