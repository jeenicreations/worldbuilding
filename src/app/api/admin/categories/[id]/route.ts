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
    accentColor?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const updated = await mutateVaultDb((db) => {
    const cat = db.categories.find((c) => c.id === id);
    if (!cat) return null;

    if (typeof body.name === "string" && body.name.trim()) {
      cat.name = body.name.trim();
      cat.slug =
        cat.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || cat.slug;
    }
    if (typeof body.description === "string") {
      cat.description = body.description.trim();
    }
    if (typeof body.accentColor === "string" && body.accentColor.trim()) {
      cat.accentColor = body.accentColor.trim();
    }
    return cat;
  });

  if (!updated) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, category: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const result = await mutateVaultDb((db) => {
    if (db.categories.length <= 1) {
      return {
        ok: false as const,
        reason: "Cannot delete the last remaining category.",
      };
    }
    const idx = db.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      return { ok: false as const, reason: "Category not found." };
    }
    db.categories.splice(idx, 1);
    const fallback = db.categories[0];
    if (fallback) {
      for (const photo of db.photos) {
        if (photo.categoryId === id) photo.categoryId = fallback.id;
      }
      for (const album of db.albums) {
        if (album.categoryId === id) album.categoryId = fallback.id;
      }
    }
    return { ok: true as const };
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: result.reason === "Category not found." ? 404 : 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
