import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";
import { neon } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  const dbUrl = process.env.DATABASE_URL;
  if (!blobToken) {
    throw new Error(
      "Set BLOB_READ_WRITE_TOKEN in .env.local (or environment) before running seed:vercel."
    );
  }

  const dbPath = path.resolve(process.cwd(), ".vault-data", "vault-db.json");
  if (!fs.existsSync(dbPath)) {
    throw new Error(".vault-data/vault-db.json not found locally.");
  }
  const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
  const storageRoot = path.resolve(process.cwd(), ".vault-data", "storage");

  console.log(`Uploading ${db.photos.length} photos to Private Vercel Blob...`);
  for (let i = 0; i < db.photos.length; i++) {
    const photo = db.photos[i];
    const filePath = path.resolve(storageRoot, photo.storageKey);
    const data = fs.readFileSync(filePath);
    await put(photo.storageKey, data, {
      access: "private",
      contentType: photo.mimeType || "image/jpeg",
      addRandomSuffix: false,
      allowOverwrite: true,
      token: blobToken,
    });
    if ((i + 1) % 20 === 0 || i + 1 === db.photos.length) {
      console.log(`Uploaded ${i + 1}/${db.photos.length} photos`);
    }
  }

  console.log(`Uploading ${db.pdfs.length} private PDF(s) to Private Vercel Blob...`);
  for (const pdf of db.pdfs) {
    const filePath = path.resolve(storageRoot, pdf.storageKey);
    const data = fs.readFileSync(filePath);
    await put(pdf.storageKey, data, {
      access: "private",
      contentType: "application/pdf",
      addRandomSuffix: false,
      allowOverwrite: true,
      token: blobToken,
    });
  }

  console.log("Uploading vault database catalog to Private Vercel Blob (_system/vault-db.json)...");
  await put("_system/vault-db.json", JSON.stringify(db, null, 2), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: blobToken,
  });

  if (dbUrl) {
    console.log("Syncing vault database state to Neon Postgres...");
    const sql = neon(dbUrl);
    await sql`
      CREATE TABLE IF NOT EXISTS private_vault_store (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      INSERT INTO private_vault_store (id, data, updated_at)
      VALUES ('main', ${JSON.stringify(db)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
    `;
  }

  console.log("Done! All private media and database state seeded to Vercel.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
