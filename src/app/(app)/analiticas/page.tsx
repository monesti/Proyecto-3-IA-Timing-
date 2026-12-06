import { connection } from "next/server";
import { Suspense } from "react";

import { AnalyticsDashboard } from "@/features/analytics/dashboard";

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={<p className="p-6 text-muted-foreground">Cargando analíticas…</p>}
    >
      <AnalyticsContent />
    </Suspense>
  );
}

async function AnalyticsContent() {
  await connection();
  return <AnalyticsDashboard />;
}
