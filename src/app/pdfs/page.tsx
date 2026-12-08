import { requirePageAuth } from "@/lib/auth";
import { readVaultDb } from "@/lib/db";
import { VaultNavbar } from "@/components/vault/VaultNavbar";
import { PdfVaultClient } from "@/components/vault/PdfVaultClient";

export const dynamic = "force-dynamic";

export default async function PdfsPage() {
  const session = await requirePageAuth();
  const db = await readVaultDb();

  return (
    <>
      <VaultNavbar
        username={session.sub}
        vaultTitle={db.settings.vaultTitle}
      />
      <PdfVaultClient pdfs={db.pdfs} photos={db.photos} />
    </>
  );
}
