import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import { deletePrivateFile } from "@/lib/storage";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    title?: string;
    caption?: string;
    albumId?: string;
    categoryId?: string;
    tags?: string[];
    isFeatured?: boolean;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const updated = await mutateVaultDb((db) => {
    const photo = db.photos.find((p) => p.id === id);
    if (!photo) return null;

    if (typeof body.title === "string" && body.title.trim()) {
      photo.title = body.title.trim();
    }
    if (typeof body.caption === "string") {
      photo.caption = body.caption.trim();
    }
    if (
      typeof body.albumId === "string" &&
      db.albums.some((a) => a.id === body.albumId)
    ) {
      photo.albumId = body.albumId;
    }
    if (
      typeof body.categoryId === "string" &&
      db.categories.some((c) => c.id === body.categoryId)
    ) {
      photo.categoryId = body.categoryId;
    }
    if (Array.isArray(body.tags)) {
      photo.tags = body.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
    }
    if (typeof body.isFeatured === "boolean") {
      photo.isFeatured = body.isFeatured;
      if (body.isFeatured && !db.settings.featuredPhotoIds.includes(id)) {
        db.settings.featuredPhotoIds.push(id);
      } else if (!body.isFeatured) {
        db.settings.featuredPhotoIds = db.settings.featuredPhotoIds.filter(
          (fid) => fid !== id
        );
      }
    }

    return photo;
  });

  if (!updated) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, photo: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const deletedStorageKey = await mutateVaultDb((db) => {
    const idx = db.photos.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [removed] = db.photos.splice(idx, 1);
    db.settings.featuredPhotoIds = db.settings.featuredPhotoIds.filter(
      (fid) => fid !== id
    );
    for (const album of db.albums) {
      if (album.coverPhotoId === id) {
        const replacement = db.photos.find((p) => p.albumId === album.id);
        album.coverPhotoId = replacement?.id ?? null;
      }
    }
    return removed.storageKey;
  });

  if (!deletedStorageKey) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  await deletePrivateFile(deletedStorageKey);
  return NextResponse.json({ ok: true });
}
