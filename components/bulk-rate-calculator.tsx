"use client";

import * as React from "react";
import { Calculator, MessageSquare, ArrowRight, Scale, DollarSign } from "lucide-react";
import { Link } from "@/i18n/routing";
import { useTenant } from "@/components/tenant-provider";
import { buildWhatsappUrl } from "@/lib/tenant";
import { useLocale } from "next-intl";

export interface PricedLotOption {
  slug: string;
  title: string;
  pricePerKg: number;
  priceUnit?: string | null;
}

interface BulkRateCalculatorProps {
  items: PricedLotOption[];
  defaultSlug?: string;
}

const PRESET_WEIGHTS = [
  { label: "500 kg", labelBn: "৫০০ কেজি", kg: 500 },
  { label: "1 MT (1,000 kg)", labelBn: "১ টন (১,০০০ কেজি)", kg: 1000 },
  { label: "5 MT (5,000 kg)", labelBn: "৫ টন (৫,০০০ কেজি)", kg: 5000 },
  { label: "20ft (~18 MT)", labelBn: "২০-ফুট (~১৮ টন)", kg: 18000 },
];

export function BulkRateCalculator({ items, defaultSlug }: BulkRateCalculatorProps) {
  const tenant = useTenant();
  const locale = useLocale();
  const isBn = locale === "bn";
  const isMst = tenant.tenantId === "mst";

  const validItems = React.useMemo(
    () => items.filter((i) => typeof i.pricePerKg === "number" && i.pricePerKg > 0),
    [items]
  );

  const [selectedSlug, setSelectedSlug] = React.useState<string>(
    defaultSlug || validItems[0]?.slug || ""
  );
  const [weightKg, setWeightKg] = React.useState<number>(1000);

  if (validItems.length === 0) return null;

  const activeItem =
    validItems.find((i) => i.slug === selectedSlug) || validItems[0];

  const safeKg = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 0;
  const totalUsd = safeKg * activeItem.pricePerKg;
  const formattedTotal = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(totalUsd);

  const whatsappPrefill = `Hello ${tenant.brandName},\nI would like to lock the rate & order:\n• Material: ${activeItem.title}\n• Rate: $${activeItem.pricePerKg.toFixed(2)} / kg\n• Quantity: ${safeKg.toLocaleString()} kg (${(safeKg / 1000).toFixed(2)} MT)\n• Estimated Value: ${formattedTotal} (FOB Chittagong)\n\nPlease share container loading schedule & payment terms.`;
  const whatsappOrderUrl = buildWhatsappUrl(tenant.phoneRaw, whatsappPrefill);

  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 shadow-sm space-y-5 ${
        isMst
          ? "bg-gradient-to-br from-lime-50/70 via-white to-green-50/40 dark:from-slate-900 dark:via-[#07150c] dark:to-slate-900 border-lime-300/80 dark:border-lime-900/60"
          : "bg-slate-50/80 dark:bg-slate-900/70 border-emerald-200/80 dark:border-emerald-800/60"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              isMst
                ? "bg-green-800 text-lime-300"
                : "bg-emerald-700 text-white"
            }`}
          >
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {isBn
                ? "তাৎক্ষণিক বাল্ক ওজন ও মূল্য ক্যালকুলেটর"
                : "Instant Bulk Weight & Cost Estimator"}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn
                ? "কেজি বা টন লিখুন এবং সরাসরি হোয়াটসঅ্যাপে রেট লক করুন"
                : "Calculate estimated FOB container value and lock rate via WhatsApp"}
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase w-fit ${
            isMst
              ? "bg-lime-100 text-green-900 dark:bg-lime-950 dark:text-lime-300 border border-lime-300 dark:border-lime-800"
              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          }`}
        >
          ${activeItem.pricePerKg.toFixed(2)} / kg
        </span>
      </div>

      {/* Product Selector (if multiple priced lots passed) */}
      {validItems.length > 1 && (
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            {isBn ? "মেটেরিয়াল নির্বাচন করুন" : "Select Material Stream"}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {validItems.map((it) => {
              const active = it.slug === activeItem.slug;
              return (
                <button
                  key={it.slug}
                  type="button"
                  onClick={() => setSelectedSlug(it.slug)}
                  className={`p-2.5 rounded-xl border text-left transition text-xs ${
                    active
                      ? isMst
                        ? "bg-green-900 text-white border-green-900 shadow-sm"
                        : "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                      : "bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-lime-500"
                  }`}
                >
                  <div className="font-bold line-clamp-1">{it.title}</div>
                  <div
                    className={`font-mono text-[11px] mt-0.5 ${
                      active ? "text-lime-300" : "text-emerald-600 dark:text-lime-400 font-bold"
                    }`}
                  >
                    ${it.pricePerKg.toFixed(2)} / kg
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity Presets + Custom Weight Input */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-lime-700 dark:text-lime-400" />
            <span>{isBn ? "পরিমাণ (কেজি)" : "Estimated Order Weight (kg)"}</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_WEIGHTS.map((preset) => (
              <button
                key={preset.kg}
                type="button"
                onClick={() => setWeightKg(preset.kg)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border ${
                  weightKg === preset.kg
                    ? "bg-slate-900 dark:bg-lime-500 text-white dark:text-slate-950 border-slate-900 dark:border-lime-500"
                    : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-lime-500"
                }`}
              >
                {isBn ? preset.labelBn : preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 relative">
            <input
              type="number"
              min={100}
              step={100}
              value={weightKg || ""}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 pr-12 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-lime-500"
              placeholder="1000"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-slate-400">
              kg
            </span>
          </div>

          <div className="sm:col-span-7 p-3 rounded-xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                {isBn ? "আনুমানিক মোট মূল্য (FOB)" : "Estimated Total (Indicative FOB)"}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-lime-400 font-mono flex items-center gap-1">
                <DollarSign className="w-4 h-4 shrink-0" />
                <span>{formattedTotal.replace("$", "")} USD</span>
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-300 font-mono">
              <div>{(safeKg / 1000).toFixed(2)} MT</div>
              <div className="text-[10px] text-slate-400">@ ${activeItem.pricePerKg.toFixed(2)}/kg</div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
        <a
          href={whatsappOrderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-extrabold text-xs sm:text-sm shadow-md transition active:scale-[0.98]"
        >
          <MessageSquare className="w-4 h-4 fill-slate-950" />
          <span>
            {isBn
              ? `WhatsApp-এ রেট লক করুন (${tenant.phoneDisplay})`
              : `Lock Rate on WhatsApp (${tenant.phoneDisplay})`}
          </span>
        </a>

        <Link
          href={`/inquiry?product=${encodeURIComponent(activeItem.slug)}`}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs transition"
        >
          <span>{isBn ? "অফিসিয়াল RFQ" : "Official RFQ"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
