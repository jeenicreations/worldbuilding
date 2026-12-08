import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { readVaultDb } from "@/lib/db";
import { readPrivateFile } from "@/lib/storage";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const db = await readVaultDb();
  const photo = db.photos.find((p) => p.id === id);
  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const file = await readPrivateFile(photo.storageKey);
  if (!file) {
    return NextResponse.json(
      { error: "Private file not found" },
      { status: 404 }
    );
  }

  const download = request.nextUrl.searchParams.get("download") === "1";
  const ext = photo.mimeType === "image/png" ? "png" : photo.mimeType === "image/webp" ? "webp" : "jpg";
  const safeName = `${photo.title.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 60)}.${ext}`;

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": photo.mimeType || file.contentType || "image/jpeg",
      "Content-Length": String(file.buffer.byteLength),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": download
        ? `attachment; filename="${safeName}"`
        : `inline; filename="${safeName}"`,
    },
  });
}
