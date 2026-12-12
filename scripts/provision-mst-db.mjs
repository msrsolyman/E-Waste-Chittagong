import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function buildTenantDbUrl(rawUrl, targetDbName) {
  if (!rawUrl) return "";
  const url = new URL(rawUrl);
  url.pathname = `/${targetDbName}`;
  return url.toString();
}

async function ensureDatabaseExists(adminDbUrl, targetDbName) {
  const adminPrisma = new PrismaClient({
    datasources: { db: { url: adminDbUrl } },
  });

  try {
    const existing = await adminPrisma.$queryRawUnsafe(
      `SELECT 1 FROM pg_database WHERE datname = '${targetDbName}'`
    );
    if (Array.isArray(existing) && existing.length > 0) {
      console.log(`Database "${targetDbName}" already exists.`);
    } else {
      console.log(`Creating database "${targetDbName}"...`);
      await adminPrisma.$executeRawUnsafe(`CREATE DATABASE "${targetDbName}"`);
      console.log(`Created database "${targetDbName}" successfully.`);
    }
  } finally {
    await adminPrisma.$disconnect();
  }
}

async function main() {
  loadEnvLocal();

  const baseUrl = process.env.DATABASE_URL;
  const baseDirectUrl = process.env.DIRECT_URL || baseUrl;

  if (!baseUrl) {
    throw new Error("DATABASE_URL is not set in environment or .env.local");
  }

  const targetDb = "mst_ewaste_db";
  const mstDatabaseUrl = process.env.MST_DATABASE_URL || buildTenantDbUrl(baseUrl, targetDb);
  const mstDirectUrl = process.env.MST_DIRECT_URL || buildTenantDbUrl(baseDirectUrl, targetDb);

  // 1. Create database if missing using base connection
  await ensureDatabaseExists(baseDirectUrl, targetDb);

  // 2. Push Prisma schema to mst_ewaste_db
  console.log(`Pushing Prisma schema to ${targetDb}...`);
  execSync("npx prisma db push --skip-generate", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: mstDatabaseUrl,
      DIRECT_URL: mstDirectUrl,
    },
  });

  // 3. Seed MST E Waste Recycling initial data into mst_ewaste_db
  const mstPrisma = new PrismaClient({
    datasources: { db: { url: mstDatabaseUrl } },
  });

  try {
    console.log(`Seeding initial data into ${targetDb}...`);

    const adminPass = process.env.MST_ADMIN_PASSWORD || "MST@Admin2026!";
    const managerPass = process.env.MST_MANAGER_PASSWORD || "MST@Manager2026!";

    const adminHash = await bcrypt.hash(adminPass, 12);
    const managerHash = await bcrypt.hash(managerPass, 12);

    await mstPrisma.user.upsert({
      where: { email: "admin@mstewaste.com" },
      update: {
        passwordHash: adminHash,
        isActive: true,
        role: "SUPER_ADMIN",
      },
      create: {
        email: "admin@mstewaste.com",
        name: "MST Operations Executive",
        passwordHash: adminHash,
        role: "SUPER_ADMIN",
        isActive: true,
      },
    });

    await mstPrisma.user.upsert({
      where: { email: "manager@mstewaste.com" },
      update: {
        passwordHash: managerHash,
        isActive: true,
        role: "CONTENT_MANAGER",
      },
      create: {
        email: "manager@mstewaste.com",
        name: "MST Catalogue Officer",
        passwordHash: managerHash,
        role: "CONTENT_MANAGER",
        isActive: true,
      },
    });

    // Categories tailored to MST E Waste Recycling logo streams
    const catComputers = await mstPrisma.category.upsert({
      where: { slug: "desktop-laptop-it-systems" },
      update: {},
      create: {
        slug: "desktop-laptop-it-systems",
        nameEn: "Desktop, Laptop & IT Systems Scrap",
        nameBn: "ডেস্কটপ, ল্যাপটপ ও আইটি সিস্টেম স্ক্র্যাপ",
        nameZh: "台式机、笔记本及企业IT系统废料",
        nameJa: "デスクトップ・ノートPC・IT機器スクラップ",
        descriptionEn:
          "Decommissioned enterprise tower PCs, corporate laptops, server chassis, and structured computer scrap lots sorted for metal and board recovery.",
        descriptionBn:
          "মেটাল ও সার্কিট বোর্ড রিকভারির জন্য বাছাইকৃত কর্পোরেট ডেস্কটপ টাওয়ার, ল্যাপটপ, সার্ভার চেসিস এবং আইটি হার্ডওয়্যার স্ক্র্যাপ লট।",
        descriptionZh:
          "退役企业台式主机、商用笔记本电脑、服务器机箱及按金属与板卡回收分级整理的IT系统废料。",
        descriptionJa:
          "金属および基板回収向けに選別された法人向けデスクトップPC、ノートパソコン、サーバー筐体などのIT機器スクラップ。",
        imageUrl: "/images/products/facility-dismantling.jpg",
        displayOrder: 1,
      },
    });

    const catPcb = await mstPrisma.category.upsert({
      where: { slug: "high-grade-pcb-motherboards" },
      update: {},
      create: {
        slug: "high-grade-pcb-motherboards",
        nameEn: "Printed Circuit Boards & Motherboards",
        nameBn: "প্রিন্টেড সার্কিট বোর্ড ও মাদারবোর্ড",
        nameZh: "高品位印刷电路板与服务器主板",
        nameJa: "高品位プリント基板・マザーボード",
        descriptionEn:
          "Cleanly separated desktop, laptop, and green-gold telecom motherboards graded by IC density and precious metal content.",
        descriptionBn:
          "আইসি ঘনত্ব ও মূল্যবান ধাতুর মান অনুযায়ী গ্রেডিং করা পরিষ্কার ডেস্কটপ, ল্যাপটপ ও টেলিকম মাদারবোর্ড স্ক্র্যাপ।",
        descriptionZh:
          "按IC芯片密度与贵金属含量分级的台式机主板、笔记本主板及通信绿板。",
        descriptionJa:
          "IC実装密度および貴金属含有率に基づき選別されたPC・ノート・通信機器用マザーボード。",
        imageUrl: "/images/products/pcb-motherboards.jpg",
        displayOrder: 2,
      },
    });

    const catMobileIc = await mstPrisma.category.upsert({
      where: { slug: "mobile-telecom-ic-processors" },
      update: {},
      create: {
        slug: "mobile-telecom-ic-processors",
        nameEn: "Mobile, Telecom & IC Processor Lots",
        nameBn: "মোবাইল, টেলিকম ও আইসি প্রসেসর লট",
        nameZh: "手机主板、通信模块及CPU处理器",
        nameJa: "モバイル基板・通信機器・CPUプロセッサ",
        descriptionEn:
          "High-yield smartphone logic boards, ceramic/fiber CPU processors, gold-finger RAM modules, and telecom transceiver cards.",
        descriptionBn:
          "হাই-ইল্ড স্মার্টফোন লজিক বোর্ড, সিরামিক ও ফাইবার সিপিইউ প্রসেসর, গোল্ড-ফিঙ্গার র‍্যাম ও টেলিকম ট্রান্সসিভার বোর্ড।",
        descriptionZh:
          "高回收率智能手机逻辑板、陶瓷与纤维CPU处理器、镀金内存条及通信收发器板卡。",
        descriptionJa:
          "高品位スマートフォン基板、セラミック／ファイバーCPU、金メッキRAMおよび通信モジュール。",
        imageUrl: "/images/products/cpu-scrap.jpg",
        displayOrder: 3,
      },
    });

    const catDrivesPeripherals = await mstPrisma.category.upsert({
      where: { slug: "hard-drives-monitors-peripherals" },
      update: {},
      create: {
        slug: "hard-drives-monitors-peripherals",
        nameEn: "Hard Drives, Monitors & Peripherals",
        nameBn: "হার্ডড্রাইভ, মনিটর ও পেরিফেরালস",
        nameZh: "硬盘驱动器、显示器及电脑外设废料",
        nameJa: "HDD・モニター・PC周辺機器スクラップ",
        descriptionEn:
          "Segregated HDD assemblies, aluminum drive casings, dismantled LCD/LED controller boards, power supplies, and cabling.",
        descriptionBn:
          "আলাদা করা হার্ডড্রাইভ ইউনিট, অ্যালুমিনিয়াম কেসিং, মনিটর কন্ট্রোলার বোর্ড, পাওয়ার সাপ্লাই ও কেবল স্ক্র্যাপ।",
        descriptionZh:
          "分类整理的企业级硬盘、铝制外壳、拆解显示器控制板、电源模块及线缆废料。",
        descriptionJa:
          "選別済みHDDユニット、アルミ筐体、液晶モニター制御基板、電源ユニットおよびケーブル類。",
        imageUrl: "/images/products/telecom-boards.jpg",
        displayOrder: 4,
      },
    });

    // 4 Unique MST B2B Products (Illustrative until client uploads live facility stock photos)
    const productsData = [
      {
        slug: "mst-enterprise-desktop-laptop-lot",
        categoryId: catComputers.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "Decommissioned Corporate Laptop & Desktop Lots",
        titleBn: "কর্পোরেট ল্যাপটপ ও ডেস্কটপ কম্পিউটার লট",
        titleZh: "企业退役笔记本与台式机整机废料批次",
        titleJa: "法人向け退役ノートPC・デスクトップ機器ロット",
        shortDescEn:
          "Bulk-aggregated office workstations, laptops, and system towers sorted and palletized for downstream component recovery.",
        shortDescBn:
          "কম্পোনেন্ট ও ধাতু রিকভারির জন্য বাছাই ও প্যালেটাইজ করা বাণিজ্যিক ল্যাপটপ, ডেস্কটপ ও অফিস ওয়ার্কস্টেশন লট।",
        shortDescZh:
          "经过分类与托盘打包的企业退役台式主机与笔记本电脑批次，适用于下游组件与金属回收。",
        shortDescJa:
          "解体・素材回収向けに選別およびパレット梱包された法人向けデスクトップPC・ノートPCロット。",
        fullDescEn:
          "MST E Waste Recycling aggregates bulk obsolete IT hardware from commercial offices and institutional upgrades. Units are segregated by form factor—desktop towers, laptops, and power assemblies—and stripped of hazardous batteries prior to export containerization.",
        fullDescBn:
          "এমএসটি ই ওয়েস্ট রিসাইক্লিং বিভিন্ন কর্পোরেট অফিস ও প্রতিষ্ঠান থেকে প্রাপ্ত অকেজো আইটি হার্ডওয়্যার সংগ্রহ করে। নিরাপদে ব্যাটারি আলাদা করার পর ডেস্কটপ ও ল্যাপটপ ইউনিটগুলো রফতানি উপযোগী কনটেইনারে প্যাকিং করা হয়।",
        fullDescZh:
          "MST E Waste Recycling 从商业机构与企业系统升级中集中收集退役IT设备。所有设备均按台式主机、笔记本及电源模块分类，并在装柜出口前安全移除电池部件。",
        fullDescJa:
          "MST E Waste Recyclingは、企業オフィス等から回収された退役IT機器を一括集約し、デスクトップ・ノートPC・電源ユニット別に選別し、バッテリーを安全に除去した上で輸出コンテナ梱包を行います。",
        grade: "Corporate IT Mixed / Dismantled Grade",
        origin: "Chittagong, Bangladesh",
        packaging: "Shrink-wrapped Euro Pallets / Jumbo Bags",
        minOrderQuantity: "2 Metric Tons",
        images: JSON.stringify(["/images/products/facility-dismantling.jpg"]),
      },
      {
        slug: "mst-high-density-motherboard-pcb",
        categoryId: catPcb.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "High-Density Desktop & Server Motherboard PCBs",
        titleBn: "হাই-ডেনসিটি ডেস্কটপ ও সার্ভার মাদারবোর্ড পিসিবি",
        titleZh: "高密度台式机与服务器主板电路板",
        titleJa: "高密度デスクトップ・サーバーマザーボード基板",
        shortDescEn:
          "Clean green/gold circuit boards depopulated of oversized heatsinks and steel brackets for efficient smelter refining.",
        shortDescBn:
          "বড় হিটসিংক ও স্টিল ব্র্যাকেট মুক্ত পরিষ্কার সবুজ/গোল্ড সার্কিট বোর্ড—রিফাইনারি ও মেল্টিংয়ের জন্য প্রস্তুত।",
        shortDescZh:
          "已清除大型铝散热片与铁质支架的洁净台式机及服务器主板，专为贵金属冶炼厂高效率回收而分级。",
        shortDescJa:
          "大型ヒートシンクおよび金属ブラケットを除去済みの高品位マザーボード基板。",
        fullDescEn:
          "Our manual dismantling benches remove bulky aluminum heatsinks, CMOS coin cells, and iron backplates so buyers receive high-purity multi-layer FR4 motherboards rich in gold-plated pins, BGA chips, copper traces, and palladium.",
        fullDescBn:
          "আমাদের দক্ষ কর্মীরা বোর্ড থেকে অতিরিক্ত অ্যালুমিনিয়াম হিটসিংক, সিমস ব্যাটারি এবং লোহার পাত অপসারণ করে, যাতে বায়াররা সর্বোচ্চ বিশুদ্ধতার গোল্ড-পিন ও বিজিএ চিপ সমৃদ্ধ মাদারবোর্ড পান।",
        fullDescZh:
          "我们的专业人工拆解线预先去除铝质散热器、纽扣电池与铁质背板，确保买家获得富含镀金针脚、BGA芯片与铜箔的高纯度多层FR4主板。",
        fullDescJa:
          "専門の解体ラインにてアルミヒートシンク、CMOS電池、鉄製バックプレートを除去し、金メッキピンやBGAチップを豊富に含む高純度FR4多層基板として出荷します。",
        grade: "Grade A Clean Motherboard / Server PCB",
        origin: "Chittagong, Bangladesh",
        packaging: "1 MT Reinforced FIBC Bulk Bags",
        minOrderQuantity: "1 Metric Ton",
        images: JSON.stringify(["/images/products/pcb-motherboards.jpg"]),
      },
      {
        slug: "mst-mobile-logic-cpu-ram-lot",
        categoryId: catMobileIc.id,
        status: "PUBLISHED",
        isFeatured: true,
        titleEn: "Mobile Logic Boards, Gold RAM & CPU Processor Scrap",
        titleBn: "মোবাইল লজিক বোর্ড, গোল্ড র‍্যাম ও সিপিইউ প্রসেসর স্ক্র্যাপ",
        titleZh: "手机主板、镀金内存条与CPU处理器芯片料",
        titleJa: "モバイルロジック基板・金メッキRAM・CPUスクラップ",
        shortDescEn:
          "Precious-metal-bearing mobile phone PCBs, dual-gold-edge memory sticks, and sorted silicon/ceramic processors.",
        shortDescBn:
          "মূল্যবান ধাতু সমৃদ্ধ স্মার্টফোন পিসিবি, গোল্ড-এজ র‍্যাম স্টিক এবং বাছাইকৃত সিরামিক ও ফাইবার প্রসেসর।",
        shortDescZh:
          "高含量贵金属手机逻辑板、双面镀金内存条及按陶瓷/绿纤维严格分选的CPU处理器。",
        shortDescJa:
          "貴金属含有量の高いスマートフォン基板、金メッキ端子RAMモジュール、選別済みCPUプロセッサ。",
        fullDescEn:
          "High-concentration electronic recovery stream combining battery-free mobile phone boards, DDR2/DDR3/DDR4 memory modules, and clean Intel/AMD processors packed in sealed security drums for international refineries.",
        fullDescBn:
          "ব্যাটারিমুক্ত মোবাইল ফোন বোর্ড, ডিডিআর২/ডিডিআর৩/ডিডিআর৪ র‍্যাম মডিউল এবং বাছাইকৃত প্রসেসর আন্তর্জাতিক রিফাইনারির জন্য সিলড স্টিল ড্রামে প্যাকিং করা হয়।",
        fullDescZh:
          "汇集无电池智能手机主板、DDR2/DDR3/DDR4内存条及纯净CPU处理器的高浓缩贵金属废料，采用密封钢桶包装以保障高价值货运安全。",
        fullDescJa:
          "バッテリー除去済みのモバイル基板、DDRメモリ、CPUプロセッサを高純度で選別し、海外精錬メーカー向けに密閉スチールドラムで梱包出荷します。",
        grade: "Precious Metal High-Yield Stream",
        origin: "Chittagong, Bangladesh",
        packaging: "200L Sealed Steel Drums / Security Crates",
        minOrderQuantity: "500 kg (Trial Lots Accepted)",
        images: JSON.stringify(["/images/products/cpu-scrap.jpg"]),
      },
      {
        slug: "mst-hdd-monitor-peripheral-boards",
        categoryId: catDrivesPeripherals.id,
        status: "PUBLISHED",
        isFeatured: false,
        titleEn: "Hard Drives, LCD Monitor Boards & Peripheral Scrap",
        titleBn: "হার্ডড্রাইভ, এলসিডি মনিটর বোর্ড ও পেরিফেরাল স্ক্র্যাপ",
        titleZh: "硬盘、液晶显示器控制板及外设电子废料",
        titleJa: "HDD・液晶モニター基板・周辺機器スクラップ",
        shortDescEn:
          "Data-sanitized mechanical hard drives, HDD logic boards, display driver PCBs, and sorted mouse/adapter cabling.",
        shortDescBn:
          "নিরাপদ হার্ডড্রাইভ, এইচডিডি লজিক বোর্ড, মনিটর ড্রাইভার পিসিবি এবং বাছাইকৃত অ্যাডাপ্টার ও কেবল স্ক্র্যাপ।",
        shortDescZh:
          "机械硬盘单元、硬盘控制板、LCD/LED显示器驱动板及分类后的鼠标、电源适配器与铜线废料。",
        shortDescJa:
          "HDDユニット、HDDロジック基板、モニター制御基板および選別済み周辺機器・ケーブル類。",
        fullDescEn:
          "Systematic separation of 3.5-inch and 2.5-inch HDDs, display timing control (T-Con) boards, printer logic modules, and external copper-core power cords for specialized non-ferrous and PCB recovery partners.",
        fullDescBn:
          "৩.৫ ও ২.৫ ইঞ্চি হার্ডড্রাইভ, মনিটর কন্ট্রোল বোর্ড, প্রিন্টার মডিউল এবং কপার-কোর পাওয়ার কেবল আলাদাভাবে গ্রেডিং ও প্যাকিং করা হয়।",
        fullDescZh:
          "将3.5英寸及2.5英寸硬盘、显示器T-Con驱动板、打印机主板及铜芯电源线缆系统分离，满足专业有色金属与电路板回收合作伙伴的需求。",
        fullDescJa:
          "3.5インチ・2.5インチHDD、ディスプレイ制御基板（T-Con）、プリンタ基板、銅線ケーブルを系統的に分離し、非鉄金属および基板回収パートナー向けに供給します。",
        grade: "Segregated Peripheral & Drive Stream",
        origin: "Chittagong, Bangladesh",
        packaging: "Palletized Gaylord Boxes / Jumbo Bags",
        minOrderQuantity: "3 Metric Tons",
        images: JSON.stringify(["/images/products/telecom-boards.jpg"]),
      },
    ];

    for (const prod of productsData) {
      await mstPrisma.product.upsert({
        where: { slug: prod.slug },
        update: {},
        create: prod,
      });
    }

    // Store initial MST company profile settings (editable anytime in /admin/settings)
    const defaultProfile = {
      brandName: "MST E Waste Recycling",
      tagline: "Circular Electronics Recovery & Responsible B2B Scrap Export",
      officialEmail: "contact@mstewaste.com",
      phoneDisplay: "+880 1352-328093",
      phoneRaw: "+8801352328093",
      streetAddress: "Chittagong Industrial Recycling Zone, Chittagong, Bangladesh",
      operatingHours: "Saturday – Thursday: 9:00 AM – 6:00 PM (GMT+6)",
      siteUrl: "https://www.ewastechittagong.com",
      metaPixelId: "",
      metaCapiPixelId: "",
      metaCapiAccessToken: "",
    };

    await mstPrisma.companySetting.upsert({
      where: { key: "company_profile" },
      update: {},
      create: {
        key: "company_profile",
        value: JSON.stringify(defaultProfile),
      },
    });

    // Clean summary
    const [uCount, cCount, pCount, gCount, iCount] = await Promise.all([
      mstPrisma.user.count(),
      mstPrisma.category.count(),
      mstPrisma.product.count(),
      mstPrisma.galleryItem.count(),
      mstPrisma.inquiry.count(),
    ]);

    console.log("\n=== MST DATABASE PROVISIONING COMPLETE ===");
    console.log(`Database: ${targetDb}`);
    console.log(`Users: ${uCount} (admin@mstewaste.com / manager@mstewaste.com)`);
    console.log(`Categories: ${cCount}`);
    console.log(`Products: ${pCount}`);
    console.log(`Gallery Items: ${gCount} (Clean — ready for MST authentic uploads)`);
    console.log(`Inquiries: ${iCount} (Clean — isolated from E-Waste Chittagong)`);
  } finally {
    await mstPrisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Provisioning Error:", err);
  process.exit(1);
});
