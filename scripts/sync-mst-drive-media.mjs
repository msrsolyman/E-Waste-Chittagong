import { PrismaClient } from "@prisma/client";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const TEMP_DIR = path.resolve(process.cwd(), "tmp_mst_drive");
const MAP_FILE = path.resolve(process.cwd(), "scripts/mst_uploaded_assets.json");

const DRIVE_FILES = [
  // Green Board ($2.86/kg)
  { id: "1nFWDnfUtmovy5OGFAlj1KNM9ijOU89We", name: "IMG_0327.heic", type: "image", group: "green-board", category: "MATERIAL", titleEn: "High-Grade Green Circuit Boards Lot 01", titleBn: "হাই-গ্রেড গ্রিন সার্কিট বোর্ড লট ০১" },
  { id: "1AloIiaE_Flzjdac46aFMeoYV8is3UQu-", name: "IMG_0328.heic", type: "image", group: "green-board", category: "MATERIAL", titleEn: "Sorted Green & Multi-Slot Motherboard Pile", titleBn: "বাছাইকৃত গ্রিন ও মাল্টি-স্লট মাদারবোর্ড স্তূপ" },
  { id: "1CFVRDLP_eeM5ct-NUld3k4TLz_BGxUNo", name: "IMG_0329.heic", type: "image", group: "green-board", category: "DISMANTLING", titleEn: "Manual Inspection of Grade A Green Boards", titleBn: "গ্রেড এ গ্রিন বোর্ড সরাসরি যাচাই ও সর্টিং" },
  { id: "1ojFI7OOJpn4otREyC_ZyAXTk--Fcvwkm", name: "IMG_0330.heic", type: "image", group: "green-board", category: "MATERIAL", titleEn: "Clean Green PCBs & Expansion Boards Close-Up", titleBn: "পরিষ্কার গ্রিন পিসিবি ও এক্সপ্যানশন বোর্ড" },
  { id: "14rs4WduFbI_F2b0dZXpRyBmVD1Obioam", name: "IMG_0331.heic", type: "image", group: "green-board", category: "MATERIAL", titleEn: "Server & Desktop Green Motherboards Lot", titleBn: "সার্ভার ও ডেস্কটপ গ্রিন মাদারবোর্ড লট" },
  { id: "1XC6S_30eQwjAm4dSK5T62NO2B18VsbGa", name: "IMG_0332.heic", type: "image", group: "green-board", category: "PROCESSING", titleEn: "High-Density Socket Boards Ready for Export", titleBn: "রফতানির জন্য প্রস্তুত হাই-ডেনসিটি সকেট বোর্ড" },
  { id: "1rcXtf0s1RToxBmO2tqxYzdAdTfQS5S0q", name: "IMG_0333.mov",  type: "video", group: "green-board", category: "MATERIAL", titleEn: "Live Yard Video: High-Grade Green Boards ($2.86/kg)", titleBn: "সরাসরি ভিডিও: হাই-গ্রেড গ্রিন বোর্ড স্টক ($2.86/kg)" },
  { id: "1UJPd_TWrnZa_7fznT2UiweLD7N9bRPiY", name: "IMG_0334.heic", type: "image", group: "green-board", category: "MATERIAL", titleEn: "Bulk Green Motherboard Aggregation Yard", titleBn: "বাল্ক গ্রিন মাদারবোর্ড সংগ্রহ ও স্টেজিং" },
  { id: "1X7E_RGaoDlUrg35HM2bRe0xYD-gZFXYr", name: "IMG_0335.heic", type: "image", group: "green-board", category: "PROCESSING", titleEn: "Segregated Green Circuitry Full-View Lot", titleBn: "পৃথকীকৃত গ্রিন সার্কিট বোর্ডের পূর্ণাঙ্গ লট" },

  // Insulated Wire ($1.20/kg)
  { id: "1ARS-hjt2rNrbK6-z0JlYmTifKDjMAiO5", name: "IMG_0336.heic", type: "image", group: "wire-cable", category: "MATERIAL", titleEn: "Insulated Electronic & Communication Wire Heap", titleBn: "ইনসুলেটেড ইলেকট্রনিক ও কমিউনিকেশন তারের স্তূপ" },
  { id: "1LYvPdbMjoLIAOaNXPWREr1TStFxjBXcO", name: "IMG_0337.heic", type: "image", group: "wire-cable", category: "FACILITY", titleEn: "Color-Separated Insulated Copper Cables Yard", titleBn: "রং অনুযায়ী বাছাইকৃত ইনসুলেটেড কপার কেবল ইয়ার্ড" },
  { id: "1cgFJOfyFXNTlETEDsMGeeA-9ENLJG8OA", name: "IMG_0338.heic", type: "image", group: "wire-cable", category: "MATERIAL", titleEn: "Multi-Gauge Mixed Insulated Copper Wire Stock", titleBn: "মাল্টি-গেজ মিক্সড ইনসুলেটেড কপার তারের স্টক" },
  { id: "1a2vEo5_6AcT3WRRheCdsysXxCCtclf3O", name: "IMG_0339.heic", type: "image", group: "wire-cable", category: "PROCESSING", titleEn: "Bagged & Bulk Wire Export Allocation ($1.20/kg)", titleBn: "বস্তাবন্দী ও বাল্ক ওয়্যার রফতানি লট ($1.20/kg)" },
  { id: "1HE8G0y6EygyZISK02vJT9WgyLKwEJQ_1", name: "IMG_0342.mov",  type: "video", group: "wire-cable", category: "FACILITY", titleEn: "Live Yard Video: Insulated Wire & Cable Stock ($1.20/kg)", titleBn: "সরাসরি ভিডিও: ইনসুলেটেড ওয়্যার ও কপার কেবল ($1.20/kg)" },
  { id: "1w5y2y7BzvzNKx9aZ5094d_43cr9QMuwN", name: "IMG_0345.heic", type: "image", group: "wire-cable", category: "FACILITY", titleEn: "Covered Warehouse Wire Baling & Sack Staging", titleBn: "গুদামের ভেতর ওয়্যার বেইলিং ও জাম্বো ব্যাগ স্টেজিং" },

  // Mixed PCB ($1.25/kg)
  { id: "11nhAHygayUeM5meudKsflcdW62yKzOF_", name: "IMG_0340.heic", type: "image", group: "mixed-pcb", category: "FACILITY", titleEn: "Covered Warehouse Mixed PCB Bulk Mound", titleBn: "গুদামের ভেতর বিশাল মিক্সড পিসিবি স্টক" },
  { id: "13zi8Lx4mixg2TvFfjpN5OG1fNyTF6XVC", name: "IMG_0341.mov",  type: "video", group: "mixed-pcb", category: "PROCESSING", titleEn: "Live Yard Video: Commercial Mixed PCB Stock ($1.25/kg)", titleBn: "সরাসরি ভিডিও: কমার্শিয়াল মিক্সড পিসিবি স্টক ($1.25/kg)" },
  { id: "1fRFawBFhhE0Fv_qtnxU7r5PRWVaN7j6S", name: "IMG_0344.heic", type: "image", group: "mixed-pcb", category: "MATERIAL", titleEn: "Tons-Scale Mixed Electronic PCB Boards Ready to Load", titleBn: "কনটেইনার লোডিংয়ের জন্য প্রস্তুত মিক্সড পিসিবি স্তূপ" },
];

async function downloadDriveFile(fileId, destPath) {
  const url = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&authuser=0&confirm=t`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${fileId}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const head = buf.slice(0, 50).toString("utf8").trim();
  if (head.startsWith("<!DOCTYPE") || head.startsWith("<html")) {
    throw new Error(`Got HTML instead of media binary for ${fileId}`);
  }
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

function uploadToCloudinary(localPath, resourceType, publicId) {
  return cloudinary.uploader.upload(localPath, {
    folder: "mst-ewaste/facility-real",
    public_id: publicId,
    resource_type: resourceType,
    overwrite: true,
    ...(resourceType === "image"
      ? { format: "jpg", transformation: [{ quality: "auto:good", angle: "exif" }] }
      : {}),
  });
}

async function main() {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  let assetMap = {};
  if (fs.existsSync(MAP_FILE)) {
    try {
      assetMap = JSON.parse(fs.readFileSync(MAP_FILE, "utf8"));
    } catch {}
  }

  for (const item of DRIVE_FILES) {
    if (assetMap[item.id]?.secureUrl) {
      console.log(`⏭️  Already uploaded: ${item.name}`);
      continue;
    }

    const rawPath = path.join(TEMP_DIR, item.name);
    console.log(`⬇️  Downloading ${item.name} (${item.id})...`);
    const bytes = await downloadDriveFile(item.id, rawPath);
    console.log(`   Downloaded ${(bytes / (1024 * 1024)).toFixed(2)} MB`);

    let uploadPath = rawPath;
    if (item.type === "video") {
      const mp4Path = path.join(TEMP_DIR, item.name.replace(/\.mov$/i, ".mp4"));
      console.log(`🎬 Converting ${item.name} -> web-optimized MP4 via ffmpeg...`);
      execSync(
        `ffmpeg -y -i "${rawPath}" -vf "scale='min(1280,iw)':-2" -c:v libx264 -preset fast -crf 24 -movflags +faststart -c:a aac -b:a 128k "${mp4Path}"`,
        { stdio: "ignore" }
      );
      uploadPath = mp4Path;
      const mp4Size = fs.statSync(mp4Path).size;
      console.log(`   Converted MP4 size: ${(mp4Size / (1024 * 1024)).toFixed(2)} MB`);
    }

    const pubId = `mst_${item.name.replace(/\.(heic|mov)$/i, "").toLowerCase()}`;
    console.log(`☁️  Uploading ${path.basename(uploadPath)} to Cloudinary (mst-ewaste/facility-real)...`);
    const uploaded = await uploadToCloudinary(uploadPath, item.type, pubId);

    const secureUrl = uploaded.secure_url;
    const posterUrl =
      item.type === "video"
        ? secureUrl.replace(/\.(mp4|mov|webm)$/i, ".jpg")
        : secureUrl;

    assetMap[item.id] = {
      ...item,
      secureUrl,
      posterUrl,
      publicId: uploaded.public_id,
      bytes: uploaded.bytes,
    };
    fs.writeFileSync(MAP_FILE, JSON.stringify(assetMap, null, 2));
    console.log(`   ✅ Uploaded: ${secureUrl}`);
  }

  // Clean temp directory
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  // Connect strictly to MST DB (mst_ewaste_db)
  const mstUrl = new URL(process.env.DATABASE_URL);
  mstUrl.pathname = "/mst_ewaste_db";
  const mstPrisma = new PrismaClient({ datasources: { db: { url: mstUrl.toString() } } });

  try {
    console.log("\n📦 Updating mst_ewaste_db with real media, pricing, and +8801352328094...");

    // 1. Update phone & WhatsApp in company_profile
    const existingProfile = await mstPrisma.companySetting.findUnique({
      where: { key: "company_profile" },
    });
    const profileObj = existingProfile?.value ? JSON.parse(existingProfile.value) : {};
    profileObj.brandName = "MST E Waste Recycling";
    profileObj.phoneDisplay = "+880 1352-328094";
    profileObj.phoneRaw = "+8801352328094";
    profileObj.siteUrl = "https://www.mstewaste.com";
    await mstPrisma.companySetting.upsert({
      where: { key: "company_profile" },
      update: { value: JSON.stringify(profileObj) },
      create: { key: "company_profile", value: JSON.stringify(profileObj) },
    });

    // 2. Archive old illustrative starter products so only 100% real-stock lots display
    await mstPrisma.product.updateMany({
      where: {
        slug: {
          in: [
            "mst-enterprise-desktop-laptop-lot",
            "mst-high-density-motherboard-pcb",
            "mst-mobile-logic-cpu-ram-lot",
            "mst-hdd-monitor-peripheral-boards",
          ],
        },
      },
      data: {
        status: "DRAFT",
        isFeatured: false,
      },
    });

    // 3. Ensure target categories use real MST warehouse photos
    const greenBoardHero = assetMap["1CFVRDLP_eeM5ct-NUld3k4TLz_BGxUNo"].secureUrl; // IMG_0329
    const mixedPcbHero = assetMap["11nhAHygayUeM5meudKsflcdW62yKzOF_"].secureUrl;   // IMG_0340
    const wireHero = assetMap["1w5y2y7BzvzNKx9aZ5094d_43cr9QMuwN"].secureUrl;       // IMG_0345

    const catPcb = await mstPrisma.category.upsert({
      where: { slug: "high-grade-pcb-motherboards" },
      update: {
        imageUrl: greenBoardHero,
        displayOrder: 1,
      },
      create: {
        slug: "high-grade-pcb-motherboards",
        nameEn: "Printed Circuit Boards & Motherboards",
        nameBn: "প্রিন্টেড সার্কিট বোর্ড ও মাদারবোর্ড",
        nameZh: "印刷电路板与电脑主板",
        nameJa: "プリント基板・マザーボード",
        imageUrl: greenBoardHero,
        displayOrder: 1,
      },
    });

    const catWire = await mstPrisma.category.upsert({
      where: { slug: "insulated-wire-copper-cable" },
      update: {
        imageUrl: wireHero,
        displayOrder: 2,
      },
      create: {
        slug: "insulated-wire-copper-cable",
        nameEn: "Insulated Wire & Copper Cable Scrap",
        nameBn: "ইনসুলেটেড ওয়্যার ও কপার কেবল স্ক্র্যাপ",
        nameZh: "带皮铜线与电子线缆废料",
        nameJa: "被覆銅線・ケーブルスクラップ",
        descriptionEn:
          "Bulk-sorted insulated electronic harnesses, communication cables, and PVC-coated copper wiring ready for granulator & smelter recovery.",
        descriptionBn:
          "গ্র্যানুলেশন ও কপার রিকভারির জন্য বাছাইকৃত ইনসুলেটেড ইলেকট্রনিক কেবল ও তামার তারের বাল্ক লট।",
        descriptionZh:
          "分类整理的通信线缆、电子设备线束与PVC绝缘铜线，适用于铜米机破碎与冶炼回收。",
        descriptionJa:
          "銅回収・ナゲット加工向けに選別された通信ケーブル・被覆電線スクラップ。",
        imageUrl: wireHero,
        displayOrder: 2,
      },
    });

    // 4. Upsert the 3 REAL-STOCK PRICED PRODUCTS
    const greenBoardImages = [
      "1CFVRDLP_eeM5ct-NUld3k4TLz_BGxUNo", // IMG_0329
      "1nFWDnfUtmovy5OGFAlj1KNM9ijOU89We", // IMG_0327
      "1AloIiaE_Flzjdac46aFMeoYV8is3UQu-", // IMG_0328
      "1ojFI7OOJpn4otREyC_ZyAXTk--Fcvwkm", // IMG_0330
      "14rs4WduFbI_F2b0dZXpRyBmVD1Obioam", // IMG_0331
      "1XC6S_30eQwjAm4dSK5T62NO2B18VsbGa", // IMG_0332
      "1UJPd_TWrnZa_7fznT2UiweLD7N9bRPiY", // IMG_0334
      "1X7E_RGaoDlUrg35HM2bRe0xYD-gZFXYr", // IMG_0335
    ].map((id) => assetMap[id].secureUrl);

    const mixedPcbImages = [
      "11nhAHygayUeM5meudKsflcdW62yKzOF_", // IMG_0340
      "1fRFawBFhhE0Fv_qtnxU7r5PRWVaN7j6S", // IMG_0344
    ].map((id) => assetMap[id].secureUrl);

    const wireImages = [
      "1w5y2y7BzvzNKx9aZ5094d_43cr9QMuwN", // IMG_0345
      "1ARS-hjt2rNrbK6-z0JlYmTifKDjMAiO5", // IMG_0336
      "1LYvPdbMjoLIAOaNXPWREr1TStFxjBXcO", // IMG_0337
      "1cgFJOfyFXNTlETEDsMGeeA-9ENLJG8OA", // IMG_0338
      "1a2vEo5_6AcT3WRRheCdsysXxCCtclf3O", // IMG_0339
    ].map((id) => assetMap[id].secureUrl);

    const realProducts = [
      {
        slug: "mst-high-grade-green-board-scrap",
        categoryId: catPcb.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "High-Grade Green Board & Motherboard Scrap",
        titleBn: "হাই-গ্রেড গ্রিন বোর্ড ও মাদারবোর্ড স্ক্র্যাপ",
        titleZh: "高品位绿色电路板与主板废料",
        titleJa: "高品位グリーン基板・マザーボードスクラップ",
        shortDescEn:
          "Sorted high-yield green PCBs, socket motherboards, and multi-layer industrial logic boards. Live yard inventory ready at $2.86 / kg.",
        shortDescBn:
          "বাছাইকৃত হাই-গ্রেড গ্রিন সার্কিট বোর্ড, সকেট মাদারবোর্ড ও মাল্টি-লেয়ার লজিক বোর্ড। লাইভ গুদাম স্টক রেট: $2.86 / কেজি।",
        shortDescZh:
          "经过精准分选的高含金量绿色印刷电路板、插槽主板及工业逻辑板，现货参考价 $2.86/公斤。",
        shortDescJa:
          "高含有率グリーン基板・ソケット付きマザーボード選別品。参考価格 $2.86 / kg。",
        fullDescEn:
          "Ready physical warehouse stock of High-Grade Green Board & Desktop/Industrial Motherboard Scrap at MST E Waste Recycling (Chittagong, Bangladesh).\n\n• Indicative Export Rate: $2.86 USD per kg (FOB Chittagong Port / Container Basis)\n• Material Composition: Clean multi-layer green PCBs, CPU socket boards, gold-pin connectors, high-IC controller boards, minimal bulky heatsinks.\n• Inspection: Real on-site warehouse photos and uncut video walkthrough available on this page and via live WhatsApp video call (+880 1352-328094).",
        fullDescBn:
          "MST E Waste Recycling-এর নিজস্ব গুদামে মজুদকৃত আসল হাই-গ্রেড গ্রিন বোর্ড ও মাদারবোর্ড স্ক্র্যাপ।\n\n• নির্ধারিত রেট: $2.86 USD প্রতি কেজি (FOB চট্টগ্রাম পোর্ট)\n• মেটেরিয়াল মান: পরিষ্কার মাল্টি-লেয়ার গ্রিন পিসিবি, সিপিইউ সকেট বোর্ড, গোল্ড-পিন কানেক্টর ও আইসি সমৃদ্ধ বোর্ড।\n• সরাসরি পরিদর্শন: আমাদের WhatsApp (+880 1352-328094) নম্বরে সরাসরি ভিডিও কলের মাধ্যমে বাস্তব স্টক যাচাই করে বুকিং করতে পারবেন।",
        fullDescZh:
          "MST E Waste Recycling 孟加拉国吉大港仓库现货高品位绿色电路板与电脑主板废料。\n\n• 参考出口单价：$2.86 美元/公斤（FOB吉大港）\n• 物料品质：高密度IC芯片与镀金接口洁净主板及绿板。\n• 验货支持：支持页面视频查看及 WhatsApp (+880 1352-328094) 实时视频连线验货。",
        fullDescJa:
          "MST E Waste Recycling（チッタゴン倉庫）現物在庫の高品位グリーン基板およびマザーボードスクラップ。\n\n• 参考輸出価格：$2.86 USD / kg（FOBチッタゴン港）\n• 特徴：IC高密度実装・金メッキ端子付のクリーンな選別基板。\n• 現地確認：本ページの動画およびWhatsApp（+880 1352-328094）ライブ通話で現物確認可能です。",
        grade: "Grade A Green Board",
        origin: "Chittagong, Bangladesh",
        packaging: "1 MT Reinforced FIBC Super Sacks / Containerized",
        minOrderQuantity: "1 Metric Ton (1,000 kg)",
        pricePerKg: 2.86,
        priceUnit: "USD / kg · Indicative FOB",
        images: JSON.stringify(greenBoardImages),
        videoUrl: assetMap["1rcXtf0s1RToxBmO2tqxYzdAdTfQS5S0q"].secureUrl,
      },
      {
        slug: "mst-mixed-electronic-pcb-boards",
        categoryId: catPcb.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "Mixed Electronic PCB & Commercial Circuit Boards",
        titleBn: "মিক্সড ইলেকট্রনিক পিসিবি ও সার্কিট বোর্ড",
        titleZh: "混合电子PCB与商用电路板整批废料",
        titleJa: "混合電子PCB・商用プリント基板スクラップ",
        shortDescEn:
          "Large-volume indoor-stored mixed consumer, power, and appliance circuit boards in bulk container lots at $1.25 / kg.",
        shortDescBn:
          "বিশাল গুদাম স্টক—কঞ্জ্যুমার ও ইন্ডাস্ট্রিয়াল মিক্সড ইলেকট্রনিক পিসিবি সার্কিট বোর্ড। রেট: $1.25 / কেজি।",
        shortDescZh:
          "大宗室内仓储混合消费电子、电源与商用PCB电路板废料，现货参考价 $1.25/公斤。",
        shortDescJa:
          "屋内保管の大容量混合電子PCB・家電・産業用基板ロット。参考価格 $1.25 / kg。",
        fullDescEn:
          "Tons-scale warehouse inventory of Mixed Electronic PCB & Commercial Circuit Board Scrap housed inside our covered Chittagong sorting shed.\n\n• Indicative Export Rate: $1.25 USD per kg (FOB Chittagong Port)\n• Ideal For: Copper & multi-metal pyrometallurgical smelters and mechanical PCB crushing/shredding lines.\n• Packaging: Dry-stored and packed into jumbo FIBC super sacks or bulk 20ft/40ft shipping containers.",
        fullDescBn:
          "আমাদের ইনডোর ওয়্যারহাউসে টন হিসেবে মজুদকৃত কমার্শিয়াল মিক্সড ইলেকট্রনিক পিসিবি স্ক্র্যাপ।\n\n• নির্ধারিত রেট: $1.25 USD প্রতি কেজি (FOB চট্টগ্রাম পোর্ট)\n• উপযোগিতা: কপার ও পিসিবি রিফাইনারি এবং ক্রাশিং প্ল্যান্টের জন্য অত্যন্ত উপযোগী।\n• সরাসরি যোগাযোগ ও ভিডিও ভিজিট: WhatsApp (+880 1352-328094)।",
        fullDescZh:
          "室内防潮仓库大宗储存的混合电子PCB电路板废料，适合铜冶炼厂与机械破碎分选生产线。\n\n• 参考单价：$1.25 美元/公斤（FOB吉大港）",
        fullDescJa:
          "チッタゴン屋内倉庫にて保管中の大量混合PCB基板スクラップ。銅製錬・破砕選別ライン向けに最適です。\n\n• 参考価格：$1.25 USD / kg（FOBチッタゴン港）",
        grade: "Mixed Commercial PCB Lot",
        origin: "Chittagong, Bangladesh",
        packaging: "Jumbo FIBC Bags / Bulk 20ft-40ft Containers",
        minOrderQuantity: "2 Metric Tons (2,000 kg)",
        pricePerKg: 1.25,
        priceUnit: "USD / kg · Indicative FOB",
        images: JSON.stringify(mixedPcbImages),
        videoUrl: assetMap["13zi8Lx4mixg2TvFfjpN5OG1fNyTF6XVC"].secureUrl,
      },
      {
        slug: "mst-insulated-wire-copper-cable",
        categoryId: catWire.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "Insulated Wire & Copper Cable Scrap Lot",
        titleBn: "ইনসুলেটেড ওয়্যার ও কপার কেবল স্ক্র্যাপ",
        titleZh: "带皮电子线缆与混合铜线废料批次",
        titleJa: "被覆銅線・電子ケーブルスクラップロット",
        shortDescEn:
          "Massive yard-ready heaps and bagged lots of insulated copper cables, device power cords, and comms wiring at $1.20 / kg.",
        shortDescBn:
          "গুদামে মজুদকৃত বিশাল ইনসুলেটেড কপার ওয়্যার, পাওয়ার কর্ড ও কমিউনিকেশন কেবল স্টক। রেট: $1.20 / কেজি।",
        shortDescZh:
          "现货堆场与打包就绪的各类绝缘铜线、电源线与通信电缆废料，参考价 $1.20/公斤。",
        shortDescJa:
          "大量在庫の被覆銅線・電源コード・通信ケーブルスクラップ。参考価格 $1.20 / kg。",
        fullDescEn:
          "Ready-to-load warehouse inventory of Insulated Wire & Copper Cable Scrap aggregated from dismantled IT, appliance, and telecommunications equipment.\n\n• Indicative Export Rate: $1.20 USD per kg (FOB Chittagong Port)\n• Composition: High copper-yield PVC/rubber insulated wires, sorted by gauge and color in dry indoor bays and jumbo sacks.\n• Direct Dispatch: Available immediately for 20ft and 40ft container loading via Chittagong Sea Port.",
        fullDescBn:
          "আইটি, ইলেকট্রনিক্স ও টেলিকম সরঞ্জাম থেকে সংগৃহীত এবং গুদামে বাছাইকৃত ইনসুলেটেড কপার কেবল ও তারের স্ক্র্যাপ।\n\n• নির্ধারিত রেট: $1.20 USD প্রতি কেজি (FOB চট্টগ্রাম পোর্ট)\n• প্যাকিং ও ডেলিভারি: ড্রাই ইনডোর স্টোরেজে বস্তাবন্দী অবস্থায় ২০-ফুট ও ৪০-ফুট কনটেইনার লোডিংয়ের জন্য প্রস্তুত। WhatsApp: +880 1352-328094।",
        fullDescZh:
          "来自拆解IT及通信设备的高含铜带皮电线电缆废料，按规格分类并在防潮仓库内吨袋打包就绪。\n\n• 参考单价：$1.20 美元/公斤（FOB吉大港）",
        fullDescJa:
          "IT・通信機器解体由来の高歩留まり被覆銅線・ケーブル廃材。屋内倉庫にて梱包済みで即出荷可能です。\n\n• 参考価格：$1.20 USD / kg（FOBチッタゴン港）",
        grade: "Mixed Insulated Copper Cable",
        origin: "Chittagong, Bangladesh",
        packaging: "Jumbo Woven Bags / Loose Baled Container",
        minOrderQuantity: "3 Metric Tons (3,000 kg)",
        pricePerKg: 1.2,
        priceUnit: "USD / kg · Indicative FOB",
        images: JSON.stringify(wireImages),
        videoUrl: assetMap["1HE8G0y6EygyZISK02vJT9WgyLKwEJQ_1"].secureUrl,
      },
    ];

    for (const prod of realProducts) {
      await mstPrisma.product.upsert({
        where: { slug: prod.slug },
        update: prod,
        create: prod,
      });
    }

    // 5. Refresh GalleryItem cleanly with all 18 real MST assets
    await mstPrisma.galleryItem.deleteMany({});
    for (const item of DRIVE_FILES) {
      const a = assetMap[item.id];
      const priceNote =
        item.group === "green-board"
          ? "Indicative Rate: $2.86 / kg (FOB Chittagong)"
          : item.group === "mixed-pcb"
          ? "Indicative Rate: $1.25 / kg (FOB Chittagong)"
          : "Indicative Rate: $1.20 / kg (FOB Chittagong)";

      await mstPrisma.galleryItem.create({
        data: {
          titleEn: item.titleEn,
          titleBn: item.titleBn,
          imageUrl: a.secureUrl,
          category: item.category,
          isVerified: true,
          caption: `Confirmed MST Warehouse Inventory — ${priceNote}`,
        },
      });
    }

    // 6. Update Page Banners & Home Hero setting to use authentic MST warehouse photos
    const bannerSettings = {
      hero_banner: { url: greenBoardHero },
      products_banner: { url: assetMap["1nFWDnfUtmovy5OGFAlj1KNM9ijOU89We"].secureUrl }, // IMG_0327
      gallery_banner: { url: assetMap["1w5y2y7BzvzNKx9aZ5094d_43cr9QMuwN"].secureUrl },  // IMG_0345
      about_banner: { url: assetMap["11nhAHygayUeM5meudKsflcdW62yKzOF_"].secureUrl },    // IMG_0340
      services_banner: { url: assetMap["1fRFawBFhhE0Fv_qtnxU7r5PRWVaN7j6S"].secureUrl }, // IMG_0344
      process_banner: { url: assetMap["1ojFI7OOJpn4otREyC_ZyAXTk--Fcvwkm"].secureUrl },  // IMG_0330
      contact_banner: { url: assetMap["1LYvPdbMjoLIAOaNXPWREr1TStFxjBXcO"].secureUrl },  // IMG_0337
    };

    for (const [key, val] of Object.entries(bannerSettings)) {
      await mstPrisma.companySetting.upsert({
        where: { key },
        update: { value: JSON.stringify({ ...val, updatedAt: new Date().toISOString() }) },
        create: { key, value: JSON.stringify({ ...val, updatedAt: new Date().toISOString() }) },
      });
    }

    const [pubCount, galCount] = await Promise.all([
      mstPrisma.product.count({ where: { status: "PUBLISHED" } }),
      mstPrisma.galleryItem.count(),
    ]);

    console.log("\n✅ MST DRIVE MEDIA & PRICING SYNC COMPLETE!");
    console.log(`   Published Real-Stock Products: ${pubCount}`);
    console.log(`   Verified Gallery Items: ${galCount}`);
    console.log(`   Updated Phone/WhatsApp: +880 1352-328094`);
  } finally {
    await mstPrisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("❌ Sync Error:", e);
  process.exit(1);
});
