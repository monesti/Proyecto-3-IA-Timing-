import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export default function Home() {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Cargando Hoy…</p>}>
      <HomeRedirect />
    </Suspense>
  );
}

async function HomeRedirect(): Promise<never> {
  await connection();
  redirect("/hoy");
}
