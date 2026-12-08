import fs from "node:fs/promises";
import path from "node:path";
import { put, get, del } from "@vercel/blob";

const LOCAL_STORAGE_ROOT = path.resolve(
  process.cwd(),
  ".vault-data",
  "storage"
);

function isVercelBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function resolveLocalStoragePath(storageKey: string): string {
  const cleanKey = storageKey.replace(/^\/+/, "").replace(/\\/g, "/");
  if (!cleanKey || cleanKey.includes("..")) {
    throw new Error("Invalid storage key");
  }
  const resolved = path.resolve(LOCAL_STORAGE_ROOT, cleanKey);
  if (!resolved.startsWith(LOCAL_STORAGE_ROOT + path.sep)) {
    throw new Error("Storage path traversal blocked");
  }
  return resolved;
}

export async function savePrivateFile(
  storageKey: string,
  data: Buffer,
  contentType: string
): Promise<void> {
  const cleanKey = storageKey.replace(/^\/+/, "").replace(/\\/g, "/");
  if (isVercelBlobConfigured()) {
    await put(cleanKey, data, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  const target = resolveLocalStoragePath(cleanKey);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
}

export async function readPrivateFile(storageKey: string): Promise<{
  buffer: Buffer;
  contentType?: string;
} | null> {
  const cleanKey = storageKey.replace(/^\/+/, "").replace(/\\/g, "/");

  if (isVercelBlobConfigured()) {
    try {
      const result = await get(cleanKey, { access: "private" });
      if (result && result.statusCode === 200 && result.stream) {
        const arrayBuf = await new Response(result.stream).arrayBuffer();
        return {
          buffer: Buffer.from(arrayBuf),
          contentType: result.blob.contentType,
        };
      }
    } catch {
      // Fall through to local seed fallback if bundled via outputFileTracingIncludes
    }
  }

  const target = resolveLocalStoragePath(cleanKey);
  try {
    const buffer = await fs.readFile(target);
    return { buffer };
  } catch {
    return null;
  }
}

export async function deletePrivateFile(storageKey: string): Promise<void> {
  const cleanKey = storageKey.replace(/^\/+/, "").replace(/\\/g, "/");
  if (isVercelBlobConfigured()) {
    try {
      await del(cleanKey);
    } catch {
      // Ignore missing remote blob
    }
  }

  const target = resolveLocalStoragePath(cleanKey);
  try {
    await fs.unlink(target);
  } catch {
    // Ignore missing local file
  }
}
