import { NextResponse } from "next/server";
import { getValidatedSession } from "./auth";
import type { SessionPayload } from "./types";

export async function requireApiAuth(): Promise<
  { session: SessionPayload } | { response: NextResponse }
> {
  const session = await getValidatedSession();
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Access Denied. Authentication required." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      ),
    };
  }
  return { session };
}
