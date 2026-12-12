"use client";

import * as React from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { trackMetaPageView } from "@/lib/meta-pixel";
import { useTenant } from "@/components/tenant-provider";

function MetaPixelNavigationTracker() {
  const pathname = usePathname();
  const isFirstRender = React.useRef(true);

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    trackMetaPageView();
  }, [pathname]);

  return null;
}

export function MetaPixel() {
  const { metaPixelId, tenantId } = useTenant();
  const cleanPixelId = (metaPixelId || "").replace(/[^0-9]/g, "");

  if (!cleanPixelId) return null;

  return (
    <>
      <React.Suspense fallback={null}>
        <MetaPixelNavigationTracker />
      </React.Suspense>

      {/* Tenant-Isolated Meta Pixel Base Code */}
      <Script
        id={`meta-pixel-init-${tenantId}-${cleanPixelId}`}
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${cleanPixelId}');
            fbq('track', 'PageView');
          `,
        }}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${cleanPixelId}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
