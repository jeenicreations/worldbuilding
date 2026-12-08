import { redirect } from "next/navigation";
import { getValidatedSession } from "@/lib/auth";
import { LoginVaultScreen } from "@/components/auth/LoginVaultScreen";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const session = await getValidatedSession();
  if (session) {
    redirect("/vault");
  }

  return <LoginVaultScreen />;
}
