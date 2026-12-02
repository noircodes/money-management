"use client";

import { useEffect } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  useEffect(() => {
    let active = true;

    async function finalizeAuth() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        window.location.replace("/?auth_error=oauth_failed");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const errorParam = params.get("error");

      if (errorParam) {
        if (active) window.location.replace("/?auth_error=oauth_failed");
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && active) {
          window.location.replace("/");
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (data.session && active) {
        window.location.replace("/");
        return;
      }

      if (active) {
        window.location.replace("/?auth_error=oauth_failed");
      }
    }

    finalizeAuth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-dvh flex items-center justify-center p-6">
      <div className="ledger-card px-6 py-5 text-sm font-medium" role="status">
        Menyelesaikan autentikasi akun Cash Flow...
      </div>
    </div>
  );
}
