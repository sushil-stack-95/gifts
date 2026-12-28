import { Suspense } from "react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

async function AdminGate() {
  const authenticated = await isAdminAuthenticated();
  return <AdminDashboardClient initialAuthenticated={authenticated} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-20 text-center text-sm text-[#78716C]">
          Loading Vibears Gifts admin console...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
