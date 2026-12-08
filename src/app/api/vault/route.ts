import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { readVaultDb } from "@/lib/db";

export async function GET() {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const db = await readVaultDb();
  return NextResponse.json(
    {
      username: auth.session.sub,
      settings: db.settings,
      categories: db.categories,
      albums: db.albums,
      photos: db.photos,
      pdfs: db.pdfs,
    },
    { status: 200, headers: { "Cache-Control": "private, no-store" } }
  );
}
