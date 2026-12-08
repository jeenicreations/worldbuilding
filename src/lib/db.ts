import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { get as getBlob, put as putBlob } from "@vercel/blob";
import type { VaultDatabase, VaultUser } from "./types";
import { buildInitialSeedData } from "./seed-catalog";

const PRIMARY_DB_PATH = path.resolve(process.cwd(), ".vault-data", "vault-db.json");
const TMP_DB_PATH = path.resolve(os.tmpdir(), ".vault-data", "vault-db.json");
const BLOB_DB_KEY = "_system/vault-db.json";

function getWritableDbPath(err?: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      return TMP_DB_PATH;
    }
  }
  return process.env.VERCEL ? TMP_DB_PATH : PRIMARY_DB_PATH;
}

let writeChain: Promise<unknown> = Promise.resolve();

function resolveInitialUser(): VaultUser {
  const username = process.env.VAULT_ADMIN_USERNAME?.trim();
  const rawHash = process.env.VAULT_ADMIN_PASSWORD_HASH?.trim();
  const rawPassword = process.env.VAULT_ADMIN_PASSWORD;

  if (!username) {
    throw new Error(
      "VAULT_ADMIN_USERNAME environment variable must be configured."
    );
  }

  let passwordHash = "";
  if (rawHash) {
    passwordHash = rawHash.startsWith("b64:")
      ? Buffer.from(rawHash.slice(4), "base64").toString("utf8")
      : rawHash;
  } else if (rawPassword) {
    passwordHash = bcrypt.hashSync(rawPassword, 12);
  } else {
    throw new Error(
      "Either VAULT_ADMIN_PASSWORD_HASH or VAULT_ADMIN_PASSWORD must be configured."
    );
  }

  return {
    username,
    passwordHash,
    sessionVersion: 1,
    updatedAt: new Date().toISOString(),
  };
}

function createFreshDatabase(): VaultDatabase {
  const seed = buildInitialSeedData();
  return {
    version: 1,
    user: resolveInitialUser(),
    revokedTokens: [],
    settings: seed.settings,
    categories: seed.categories,
    albums: seed.albums,
    photos: seed.photos,
    pdfs: seed.pdfs,
  };
}

function isNeonConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function isBlobDbConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function ensureNeonTable() {
  const sql = neon(process.env.DATABASE_URL!);
  await sql`
    CREATE TABLE IF NOT EXISTS private_vault_store (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  return sql;
}

async function readLocalDb(): Promise<VaultDatabase> {
  for (const candidate of [PRIMARY_DB_PATH, TMP_DB_PATH]) {
    try {
      const raw = await fs.readFile(candidate, "utf8");
      const parsed = JSON.parse(raw) as VaultDatabase;
      const nowSec = Math.floor(Date.now() / 1000);
      parsed.revokedTokens = (parsed.revokedTokens || []).filter(
        (t) => t.exp > nowSec
      );
      return parsed;
    } catch {
      // try next path
    }
  }
  const fresh = createFreshDatabase();
  await writeLocalDb(fresh);
  return fresh;
}

async function writeLocalDb(db: VaultDatabase): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  db.revokedTokens = (db.revokedTokens || []).filter((t) => t.exp > nowSec);
  const target = getWritableDbPath();
  try {
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(`${target}.tmp`, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(`${target}.tmp`, target);
  } catch (err) {
    const fallback = getWritableDbPath(err);
    if (fallback !== target) {
      await fs.mkdir(path.dirname(fallback), { recursive: true });
      await fs.writeFile(`${fallback}.tmp`, JSON.stringify(db, null, 2), "utf8");
      await fs.rename(`${fallback}.tmp`, fallback);
    } else {
      throw err;
    }
  }
}

export async function readVaultDb(): Promise<VaultDatabase> {
  if (isNeonConfigured()) {
    const sql = await ensureNeonTable();
    const rows = await sql`
      SELECT data FROM private_vault_store WHERE id = 'main' LIMIT 1
    `;
    if (rows.length > 0 && rows[0]?.data) {
      return rows[0].data as VaultDatabase;
    }
    const fresh = createFreshDatabase();
    await sql`
      INSERT INTO private_vault_store (id, data, updated_at)
      VALUES ('main', ${JSON.stringify(fresh)}::jsonb, NOW())
      ON CONFLICT (id) DO NOTHING
    `;
    return fresh;
  }

  if (isBlobDbConfigured()) {
    try {
      const res = await getBlob(BLOB_DB_KEY, {
        access: "private",
        useCache: false,
      });
      if (res && res.statusCode === 200 && res.stream) {
        const text = await new Response(res.stream).text();
        const parsed = JSON.parse(text) as VaultDatabase;
        const nowSec = Math.floor(Date.now() / 1000);
        parsed.revokedTokens = (parsed.revokedTokens || []).filter(
          (t) => t.exp > nowSec
        );
        return parsed;
      }
    } catch {
      // Seed fresh below if blob does not exist yet
    }
    const fresh = createFreshDatabase();
    await putBlob(BLOB_DB_KEY, JSON.stringify(fresh, null, 2), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return fresh;
  }

  return readLocalDb();
}

export async function mutateVaultDb<T>(
  mutator: (db: VaultDatabase) => Promise<T> | T
): Promise<T> {
  const task = writeChain.then(async () => {
    const db = await readVaultDb();
    const result = await mutator(db);
    if (isNeonConfigured()) {
      const sql = await ensureNeonTable();
      const nowSec = Math.floor(Date.now() / 1000);
      db.revokedTokens = (db.revokedTokens || []).filter((t) => t.exp > nowSec);
      await sql`
        INSERT INTO private_vault_store (id, data, updated_at)
        VALUES ('main', ${JSON.stringify(db)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `;
    } else if (isBlobDbConfigured()) {
      const nowSec = Math.floor(Date.now() / 1000);
      db.revokedTokens = (db.revokedTokens || []).filter((t) => t.exp > nowSec);
      await putBlob(BLOB_DB_KEY, JSON.stringify(db, null, 2), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
    } else {
      await writeLocalDb(db);
    }
    return result;
  });

  writeChain = task.catch(() => undefined);
  return task;
}
