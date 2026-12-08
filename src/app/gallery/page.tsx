import { requirePageAuth } from "@/lib/auth";
import { readVaultDb } from "@/lib/db";
import { VaultNavbar } from "@/components/vault/VaultNavbar";
import { GalleryClient } from "@/components/vault/GalleryClient";

export const dynamic = "force-dynamic";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ album?: string; category?: string }>;
}) {
  const session = await requirePageAuth();
  const db = await readVaultDb();
  const params = await searchParams;

  return (
    <>
      <VaultNavbar
        username={session.sub}
        vaultTitle={db.settings.vaultTitle}
      />
      <GalleryClient
        initialCategories={db.categories}
        initialAlbums={db.albums}
        initialPhotos={db.photos}
        initialAlbumFilter={params.album || "all"}
        initialCategoryFilter={params.category || "all"}
      />
    </>
  );
}
