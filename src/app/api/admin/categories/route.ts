import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import type { Category } from "@/lib/types";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    description?: string;
    accentColor?: string;
  } | null;

  const name = body?.name?.trim() || "";
  if (!name) {
    return NextResponse.json(
      { error: "Category name is required." },
      { status: 400 }
    );
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const category = await mutateVaultDb((db) => {
    const newCat: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: slug || `cat-${Date.now()}`,
      description: body?.description?.trim() || "",
      accentColor: body?.accentColor?.trim() || "#a855f7",
      sortOrder: db.categories.length + 1,
      createdAt: new Date().toISOString(),
    };
    db.categories.push(newCat);
    return newCat;
  });

  return NextResponse.json({ ok: true, category }, { status: 201 });
}
