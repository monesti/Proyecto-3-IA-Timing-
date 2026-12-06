import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { isUnauthenticatedAuthError } from "@/lib/supabase/auth-errors";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    if (isUnauthenticatedAuthError(error)) {
      return null;
    }

    throw error;
  }

  if (!data?.claims) {
    return null;
  }

  const subject = data.claims.sub;
  if (typeof subject !== "string") {
    return null;
  }

  return {
    id: subject,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}

export async function signOut() {
  "use server";

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  redirect("/acceso");
}
