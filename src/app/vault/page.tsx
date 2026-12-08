import { requirePageAuth } from "@/lib/auth";
import { readVaultDb } from "@/lib/db";
import { VaultNavbar } from "@/components/vault/VaultNavbar";
import { PrivateDashboardClient } from "@/components/vault/PrivateDashboardClient";

export const dynamic = "force-dynamic";

export default async function VaultHomePage() {
  const session = await requirePageAuth();
  const db = await readVaultDb();

  return (
    <>
      <VaultNavbar
        username={session.sub}
        vaultTitle={db.settings.vaultTitle}
      />
      <PrivateDashboardClient
        username={session.sub}
        settings={db.settings}
        categories={db.categories}
        albums={db.albums}
        photos={db.photos}
        pdfs={db.pdfs}
      />
    </>
  );
}
