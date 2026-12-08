import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import { deletePrivateFile } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const removedKey = await mutateVaultDb((db) => {
    const idx = db.pdfs.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [removed] = db.pdfs.splice(idx, 1);
    return removed.storageKey;
  });

  if (!removedKey) {
    return NextResponse.json({ error: "PDF not found" }, { status: 404 });
  }

  await deletePrivateFile(removedKey);
  return NextResponse.json({ ok: true });
}
