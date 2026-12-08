import * as mupdf from "mupdf";

export interface ExtractedPdfImage {
  index: number;
  width: number;
  height: number;
  mimeType: string;
  extension: string;
  buffer: Buffer;
  pages: number[];
}

export interface ParsedPdfResult {
  pageCount: number;
  extractedText: string;
  images: ExtractedPdfImage[];
}

export async function parseAndExtractPdf(
  pdfBuffer: Buffer
): Promise<ParsedPdfResult> {
  const doc = mupdf.Document.openDocument(pdfBuffer, "application/pdf");
  const pdfDoc = doc.asPDF();
  if (!pdfDoc) {
    throw new Error("Invalid PDF document");
  }

  const pageCount = pdfDoc.countPages();
  const textChunks: string[] = [];
  const extractedByXref = new Map<number, ExtractedPdfImage>();

  for (let i = 0; i < pageCount; i++) {
    const page = pdfDoc.loadPage(i);
    const pageText = page.toStructuredText("preserve-whitespace").asText().trim();
    if (pageText) {
      textChunks.push(`[Page ${i + 1}]\n${pageText}`);
    }

    const pageObj = pdfDoc.findPage(i);
    const contents = pageObj.get("Contents");
    let contentStr = "";
    if (contents) {
      if (contents.isArray()) {
        for (let k = 0; k < contents.length; k++) {
          const s = contents.get(k).readStream();
          contentStr += Buffer.from(s.asUint8Array()).toString("latin1") + "\n";
          s.destroy();
        }
      } else {
        const s = contents.readStream();
        contentStr = Buffer.from(s.asUint8Array()).toString("latin1");
        s.destroy();
      }
    }

    const drawnNames = [...contentStr.matchAll(/\/([A-Za-z0-9_.-]+)\s+Do/g)].map(
      (m) => m[1]
    );
    const resources = pageObj.get("Resources");
    const xobj = resources ? resources.get("XObject") : null;

    for (const name of drawnNames) {
      const val = xobj ? xobj.get(name) : null;
      if (!val || !val.isIndirect()) continue;
      const sub = val.get("Subtype")?.toString();
      if (sub !== "/Image") continue;

      const xref = val.asIndirect();
      if (extractedByXref.has(xref)) {
        const existing = extractedByXref.get(xref)!;
        if (!existing.pages.includes(i + 1)) {
          existing.pages.push(i + 1);
        }
        continue;
      }

      const width = val.get("Width")?.asNumber() || 0;
      const height = val.get("Height")?.asNumber() || 0;
      const raw = val.readRawStream();
      const rawBytes = Buffer.from(raw.asUint8Array());
      raw.destroy();

      const isJpeg = rawBytes[0] === 0xff && rawBytes[1] === 0xd8;
      if (isJpeg) {
        extractedByXref.set(xref, {
          index: extractedByXref.size + 1,
          width,
          height,
          mimeType: "image/jpeg",
          extension: "jpg",
          buffer: rawBytes,
          pages: [i + 1],
        });
      } else {
        // Convert non-JPEG streams via MuPDF image/pixmap to lossless PNG
        try {
          const img = pdfDoc.loadImage(val);
          const pix = img.toPixmap();
          const pngBytes = Buffer.from(pix.asPNG());
          pix.destroy();
          img.destroy();
          extractedByXref.set(xref, {
            index: extractedByXref.size + 1,
            width,
            height,
            mimeType: "image/png",
            extension: "png",
            buffer: pngBytes,
            pages: [i + 1],
          });
        } catch {
          // Skip unreadable mask/non-renderable XObjects
        }
      }
    }

    page.destroy();
  }

  return {
    pageCount,
    extractedText: textChunks.join("\n\n"),
    images: Array.from(extractedByXref.values()),
  };
}
