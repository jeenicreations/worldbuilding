import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import type { Album } from "@/lib/types";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    description?: string;
    categoryId?: string;
  } | null;

  const name = body?.name?.trim() || "";
  if (!name) {
    return NextResponse.json(
      { error: "Album name is required." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const album = await mutateVaultDb((db) => {
    const category =
      db.categories.find((c) => c.id === body?.categoryId) || db.categories[0];
    const newAlbum: Album = {
      id: `alb-${crypto.randomUUID().slice(0, 8)}`,
      name,
      description: body?.description?.trim() || "",
      categoryId: category?.id ?? "",
      coverPhotoId: null,
      createdAt: now,
      updatedAt: now,
    };
    db.albums.push(newAlbum);
    return newAlbum;
  });

  return NextResponse.json({ ok: true, album }, { status: 201 });
}
