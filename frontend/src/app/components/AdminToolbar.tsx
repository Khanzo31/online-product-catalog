// frontend/src/app/components/AdminToolbar.tsx
"use client";

import Link from "next/link";
import { logoutAdmin } from "@/app/actions/admin";
import { useAdmin } from "@/app/context/AdminContext";

export default function AdminToolbar() {
  const { clearAdminSession } = useAdmin();

  const handleLogout = async () => {
    clearAdminSession();
    await logoutAdmin();
  };

  return (
    <div className="bg-red-900 text-white text-xs font-bold py-2 px-4 flex justify-between items-center fixed top-0 left-0 right-0 z-[60]">
      <div className="flex items-center gap-4">
        <span className="uppercase tracking-wider">Admin Mode Active</span>
        <Link href="/dashboard" className="hover:underline text-red-100">
          Go to Dashboard
        </Link>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="hover:underline text-red-100"
      >
        Log Out
      </button>
    </div>
  );
}