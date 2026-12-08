import { requirePageAuth } from "@/lib/auth";
import { readVaultDb } from "@/lib/db";
import { VaultNavbar } from "@/components/vault/VaultNavbar";
import { AdminDashboardClient } from "@/components/vault/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requirePageAuth();
  const db = await readVaultDb();

  return (
    <>
      <VaultNavbar
        username={session.sub}
        vaultTitle={db.settings.vaultTitle}
      />
      <AdminDashboardClient
        username={session.sub}
        initialSettings={db.settings}
        initialCategories={db.categories}
        initialAlbums={db.albums}
        initialPhotos={db.photos}
        initialPdfs={db.pdfs}
      />
    </>
  );
}
