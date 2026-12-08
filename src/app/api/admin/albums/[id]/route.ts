import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    description?: string;
    categoryId?: string;
    coverPhotoId?: string | null;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const updated = await mutateVaultDb((db) => {
    const album = db.albums.find((a) => a.id === id);
    if (!album) return null;

    if (typeof body.name === "string" && body.name.trim()) {
      album.name = body.name.trim();
    }
    if (typeof body.description === "string") {
      album.description = body.description.trim();
    }
    if (
      typeof body.categoryId === "string" &&
      db.categories.some((c) => c.id === body.categoryId)
    ) {
      album.categoryId = body.categoryId;
    }
    if (body.coverPhotoId === null || typeof body.coverPhotoId === "string") {
      album.coverPhotoId = body.coverPhotoId;
    }
    album.updatedAt = new Date().toISOString();
    return album;
  });

  if (!updated) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, album: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const result = await mutateVaultDb((db) => {
    if (db.albums.length <= 1) {
      return { ok: false as const, reason: "Cannot delete the last remaining album." };
    }
    const idx = db.albums.findIndex((a) => a.id === id);
    if (idx === -1) {
      return { ok: false as const, reason: "Album not found." };
    }
    db.albums.splice(idx, 1);
    const fallbackAlbum = db.albums[0];
    for (const photo of db.photos) {
      if (photo.albumId === id && fallbackAlbum) {
        photo.albumId = fallbackAlbum.id;
      }
    }
    return { ok: true as const };
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: result.reason === "Album not found." ? 404 : 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
