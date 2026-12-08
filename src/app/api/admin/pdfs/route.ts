import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { mutateVaultDb } from "@/lib/db";
import { parseAndExtractPdf } from "@/lib/pdf-extractor";
import { savePrivateFile } from "@/lib/storage";
import type { PdfDocumentItem, PhotoItem } from "@/lib/types";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a PDF file to upload." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Only PDF files are allowed." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseAndExtractPdf(buffer);
    const pdfId = `pdf-${crypto.randomUUID().slice(0, 8)}`;
    const storageKey = `pdfs/${Date.now()}-${pdfId}.pdf`;
    await savePrivateFile(storageKey, buffer, "application/pdf");

    const title =
      String(formData.get("title") || "").trim() ||
      file.name.replace(/\.pdf$/i, "");
    const description =
      String(formData.get("description") || "").trim() ||
      `Private PDF document (${parsed.pageCount} pages, ${parsed.images.length} embedded images).`;
    const extractImages = formData.get("extractImages") !== "false";
    const albumId = String(formData.get("albumId") || "");
    const categoryId = String(formData.get("categoryId") || "");

    const extractedPhotos: PhotoItem[] = [];
    if (extractImages && parsed.images.length > 0) {
      for (const img of parsed.images) {
        const photoId = `photo-${crypto.randomUUID().slice(0, 8)}`;
        const imgKey = `photos/${pdfId}-${String(img.index).padStart(3, "0")}.${img.extension}`;
        await savePrivateFile(imgKey, img.buffer, img.mimeType);

        extractedPhotos.push({
          id: photoId,
          title: `${title} — Image ${img.index}`,
          caption: `Extracted at full native quality from "${title}" (Page ${img.pages.join(", ")}).`,
          storageKey: imgKey,
          mimeType: img.mimeType,
          width: img.width || 1440,
          height: img.height || 1920,
          sizeBytes: img.buffer.byteLength,
          albumId,
          categoryId,
          sourcePdfId: pdfId,
          sourcePages: img.pages,
          tags: ["pdf-extracted", "document"],
          isFeatured: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    const pdfRecord: PdfDocumentItem = {
      id: pdfId,
      title,
      description,
      originalFilename: file.name,
      storageKey,
      sizeBytes: buffer.byteLength,
      pageCount: parsed.pageCount,
      extractedPhotoCount: extractedPhotos.length,
      extractedText:
        parsed.extractedText ||
        "Visual PDF archive (no embedded OCR text stream detected).",
      createdAt: new Date().toISOString(),
    };

    await mutateVaultDb((db) => {
      db.pdfs.unshift(pdfRecord);
      const targetAlbum =
        db.albums.find((a) => a.id === albumId) || db.albums[0];
      const targetCategory =
        db.categories.find((c) => c.id === categoryId) ||
        db.categories.find((c) => c.id === targetAlbum?.categoryId) ||
        db.categories[0];

      for (const p of extractedPhotos) {
        p.albumId = targetAlbum?.id ?? "";
        p.categoryId = targetCategory?.id ?? "";
        db.photos.unshift(p);
      }
    });

    return NextResponse.json(
      {
        ok: true,
        pdf: pdfRecord,
        extractedPhotosCount: extractedPhotos.length,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("PDF upload error:", err);
    return NextResponse.json(
      { error: "Failed to process and upload PDF." },
      { status: 500 }
    );
  }
}
