import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import { savePrivateFile } from "@/lib/storage";
import type { PhotoItem } from "@/lib/types";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  try {
    const formData = await request.formData();
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one image file." },
        { status: 400 }
      );
    }

    const albumId = String(formData.get("albumId") || "");
    const categoryId = String(formData.get("categoryId") || "");
    const caption = String(formData.get("caption") || "").trim();
    const tagsRaw = String(formData.get("tags") || "");
    const titlePrefix = String(formData.get("titlePrefix") || "").trim();
    const isFeatured = formData.get("isFeatured") === "true";

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const createdPhotos: PhotoItem[] = [];

    for (const file of files) {
      const ext = ALLOWED_IMAGE_TYPES[file.type.toLowerCase()];
      if (!ext) {
        return NextResponse.json(
          { error: `Unsupported image type: ${file.type}` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const id = `photo-${crypto.randomUUID().slice(0, 8)}`;
      const storageKey = `photos/upload-${Date.now()}-${id}.${ext}`;
      await savePrivateFile(storageKey, buffer, file.type);

      const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      const title = titlePrefix
        ? files.length > 1
          ? `${titlePrefix} (${createdPhotos.length + 1})`
          : titlePrefix
        : baseName || "Uploaded Memory";

      createdPhotos.push({
        id,
        title,
        caption: caption || `Uploaded personal photograph (${file.name}).`,
        storageKey,
        mimeType: file.type === "image/jpg" ? "image/jpeg" : file.type,
        width: 1440,
        height: 1920,
        sizeBytes: buffer.byteLength,
        albumId,
        categoryId,
        sourcePdfId: null,
        sourcePages: [],
        tags: tags.length > 0 ? tags : ["uploaded", "personal"],
        isFeatured,
        createdAt: new Date().toISOString(),
      });
    }

    await mutateVaultDb((db) => {
      const targetAlbum =
        db.albums.find((a) => a.id === albumId) || db.albums[0];
      const targetCategory =
        db.categories.find((c) => c.id === categoryId) ||
        db.categories.find((c) => c.id === targetAlbum?.categoryId) ||
        db.categories[0];

      for (const photo of createdPhotos) {
        photo.albumId = targetAlbum?.id ?? "";
        photo.categoryId = targetCategory?.id ?? "";
        db.photos.unshift(photo);
        if (photo.isFeatured && !db.settings.featuredPhotoIds.includes(photo.id)) {
          db.settings.featuredPhotoIds.unshift(photo.id);
        }
      }

      if (targetAlbum && !targetAlbum.coverPhotoId && createdPhotos[0]) {
        targetAlbum.coverPhotoId = createdPhotos[0].id;
      }
    });

    return NextResponse.json(
      { ok: true, photos: createdPhotos },
      { status: 201 }
    );
  } catch (err) {
    console.error("Photo upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload photographs." },
      { status: 500 }
    );
  }
}
