"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { clearSessionCookies } from "@/lib/clearSession";
import { clearOfflineUserData } from "@/lib/offline/clear";
import { logout } from "@/Redux/Features/Auth/authSlice";
import { useAppDispatch } from "@/Redux/hook";
import { persistor } from "@/Redux/store";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

export default function LogoutPage() {
  const { t } = useLang();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const handleLogout = async () => {
      try {
        await clearOfflineUserData();
        await clearSessionCookies();
        dispatch(logout());
        await persistor.purge();
      } finally {
        window.location.href = "/";
      }
    };

    void handleLogout();
  }, [dispatch]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-sm font-medium text-slate-500">
      <Loader2 size={26} className="animate-spin text-[#2384c6]" />
      {t("Signing out...", "Déconnexion...")}
    </div>
  );
}
