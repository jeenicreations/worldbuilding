import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const body = (await request.json().catch(() => null)) as {
    vaultTitle?: string;
    vaultSubtitle?: string;
    heroHeading?: string;
    heroSubtitle?: string;
    welcomeMessage?: string;
    featuredPhotoIds?: string[];
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const settings = await mutateVaultDb((db) => {
    if (typeof body.vaultTitle === "string" && body.vaultTitle.trim()) {
      db.settings.vaultTitle = body.vaultTitle.trim();
    }
    if (typeof body.vaultSubtitle === "string" && body.vaultSubtitle.trim()) {
      db.settings.vaultSubtitle = body.vaultSubtitle.trim();
    }
    if (typeof body.heroHeading === "string" && body.heroHeading.trim()) {
      db.settings.heroHeading = body.heroHeading.trim();
    }
    if (typeof body.heroSubtitle === "string" && body.heroSubtitle.trim()) {
      db.settings.heroSubtitle = body.heroSubtitle.trim();
    }
    if (typeof body.welcomeMessage === "string") {
      db.settings.welcomeMessage = body.welcomeMessage.trim();
    }
    if (Array.isArray(body.featuredPhotoIds)) {
      const validSet = new Set(db.photos.map((p) => p.id));
      const nextFeatured = body.featuredPhotoIds.filter((id) =>
        validSet.has(id)
      );
      db.settings.featuredPhotoIds = nextFeatured;
      for (const photo of db.photos) {
        photo.isFeatured = nextFeatured.includes(photo.id);
      }
    }
    db.settings.updatedAt = new Date().toISOString();
    return db.settings;
  });

  return NextResponse.json({ ok: true, settings });
}
