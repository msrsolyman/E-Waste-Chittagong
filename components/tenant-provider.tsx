"use client";

import * as React from "react";
import {
  PublicTenantProfile,
  getDefaultTenantProfile,
  toPublicTenantProfile,
} from "@/lib/tenant";
import { Eye, X } from "lucide-react";

const TenantContext = React.createContext<PublicTenantProfile>(
  toPublicTenantProfile(getDefaultTenantProfile("ewc"))
);

export function TenantProvider({
  profile,
  children,
}: {
  profile: PublicTenantProfile;
  children: React.ReactNode;
}) {
  return (
    <TenantContext.Provider value={profile}>
      {children}
      {profile.isPreviewOverride && (
        <div className="fixed bottom-20 md:bottom-4 right-4 z-50 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-slate-950/95 text-white border border-lime-500/40 shadow-2xl backdrop-blur-md text-xs">
          <Eye className="w-3.5 h-3.5 text-lime-400 shrink-0" />
          <span className="font-semibold">
            Previewing: <span className="text-lime-400">{profile.brandName}</span>
          </span>
          <a
            href="?site=ewc"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold transition"
          >
            <X className="w-3 h-3" />
            <span>Exit Preview</span>
          </a>
        </div>
      )}
    </TenantContext.Provider>
  );
}

export function useTenant(): PublicTenantProfile {
  return React.useContext(TenantContext);
}
