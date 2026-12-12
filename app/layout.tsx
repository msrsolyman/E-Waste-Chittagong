import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Anek_Bangla } from "next/font/google";
import "./globals.css";
import { getTenantProfile } from "@/lib/tenant-server";
import { toPublicTenantProfile } from "@/lib/tenant";
import { TenantProvider } from "@/components/tenant-provider";

export const dynamic = "force-dynamic";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const fontBengali = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-bengali",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getTenantProfile();
  const isMst = profile.tenantId === "mst";

  return {
    title: {
      default: `${profile.brandName} | ${profile.tagline}`,
      template: `%s | ${profile.brandName}`,
    },
    description: isMst
      ? "MST E Waste Recycling transforms retired desktop systems, laptops, smartphones, hard drives, and printed circuit boards into clean, smelter-ready B2B commodity streams."
      : "E-Waste Chittagong provides ethical, international-standard electronic scrap aggregation, PCB sorting, and material recovery solutions based in Chittagong, Bangladesh.",
    keywords: isMst
      ? [
          "MST E Waste Recycling",
          "Electronics Recycling Bangladesh",
          "Computer & Laptop Scrap Exporter",
          "Mobile & PCB Scrap Recovery",
          "Circular E-Waste B2B",
          "Chittagong E-Waste Export",
        ]
      : [
          "E-Waste Chittagong",
          "Electronics Recycling Bangladesh",
          "Printed Circuit Board Scrap",
          "B2B E-Waste Exporter",
          "PCB Scrap Chittagong",
          "Chittagong Port Scrap Metal",
        ],
    authors: [{ name: profile.brandName }],
    icons: {
      icon: profile.logoUrl,
      apple: profile.logoUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getTenantProfile();
  const publicProfile = toPublicTenantProfile(profile);

  return (
    <html
      lang="en"
      data-tenant={profile.tenantId}
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontBengali.variable}`}
    >
      <body className="min-h-screen bg-background font-sans antialiased text-foreground flex flex-col">
        <TenantProvider profile={publicProfile}>{children}</TenantProvider>
      </body>
    </html>
  );
}
