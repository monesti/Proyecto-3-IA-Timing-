import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/supabase/session";

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Cargando Timing…</p>}>
      <AuthenticatedApp>{children}</AuthenticatedApp>
    </Suspense>
  );
}

async function AuthenticatedApp({ children }: { children: ReactNode }) {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    redirect("/acceso");
  }

  return <AppShell userEmail={user.email}>{children}</AppShell>;
}
