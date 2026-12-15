"use client";

import * as React from "react";
import Image from "next/image";
import { ShieldCheck, Play, Camera, Film } from "lucide-react";
import { trackMetaEvent } from "@/lib/meta-pixel";

export function ProductImageGallery({
  images,
  videoUrl,
  title,
  verifiedText = "Verified Material Lot",
}: {
  images: string[];
  videoUrl?: string | null;
  title: string;
  verifiedText?: string;
}) {
  const [selectedImage, setSelectedImage] = React.useState<string>(
    images[0] || "/images/products/pcb-motherboards.jpg"
  );
  const [showVideo, setShowVideo] = React.useState<boolean>(false);

  React.useEffect(() => {
    trackMetaEvent("ViewContent", {
      content_name: title,
      content_type: "product",
      content_category: "Electronic Scrap Lot",
    });
  }, [title]);

  return (
    <div className="space-y-3">
      {/* Main Media Frame (Photo or Real Warehouse Video) */}
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 shadow-md hover:shadow-xl transition-all duration-300 group">
        {showVideo && videoUrl ? (
          <video
            src={videoUrl}
            poster={images[0]}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <Image
            src={selectedImage}
            alt={title}
            fill
            priority
            unoptimized={selectedImage.startsWith("http")}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        )}

        <div className="absolute top-3 left-3 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold tracking-wide bg-slate-950/85 border border-emerald-500/40 text-emerald-300 backdrop-blur-md shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{verifiedText}</span>
          </span>
        </div>

        {/* Floating Toggle Pill if Video exists */}
        {videoUrl && (
          <button
            type="button"
            onClick={() => setShowVideo((v) => !v)}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-950/90 hover:bg-emerald-600 text-white border border-white/20 backdrop-blur-md shadow-lg transition cursor-pointer"
          >
            {showVideo ? (
              <>
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                <span>View Photos ({images.length})</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-lime-400 fill-lime-400" />
                <span>Watch Stock Video</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Thumbnails Row (Photos + Video Tile) */}
      {(images.length > 1 || Boolean(videoUrl)) && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {videoUrl && (
            <button
              type="button"
              onClick={() => setShowVideo(true)}
              className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 flex flex-col items-center justify-center bg-slate-950 text-white active:scale-95 transition-all duration-200 shrink-0 ${
                showVideo
                  ? "border-lime-500 ring-2 ring-lime-500/30 scale-105"
                  : "border-slate-200 dark:border-slate-800 hover:border-lime-500 opacity-85 hover:opacity-100"
              }`}
              title="Play Warehouse Video"
            >
              <Film className="w-5 h-5 text-lime-400" />
              <span className="text-[9px] font-bold mt-0.5 text-lime-300">VIDEO</span>
            </button>
          )}

          {images.map((img, idx) => {
            const isSelected = !showVideo && selectedImage === img;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setShowVideo(false);
                  setSelectedImage(img);
                }}
                className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 active:scale-95 transition-all duration-200 shrink-0 ${
                  isSelected
                    ? "border-emerald-600 ring-2 ring-emerald-600/30 scale-105 opacity-100"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-400 opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={img}
                  alt={`${title} thumbnail ${idx + 1}`}
                  fill
                  unoptimized={img.startsWith("http")}
                  sizes="64px"
                  className="object-cover transition-transform duration-300 hover:scale-105"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
