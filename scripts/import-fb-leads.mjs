import { PrismaClient } from "@prisma/client";
import fs from "fs";

const prisma = new PrismaClient();

function getCountryFromPhone(phone) {
  if (!phone) return "International (Meta Ad)";
  const p = phone.replace(/\s+/g, "");
  if (p.startsWith("+92") || p.startsWith("92")) return "Pakistan";
  if (p.startsWith("+91") || p.startsWith("91")) return "India";
  if (p.startsWith("+62") || p.startsWith("62")) return "Indonesia";
  if (p.startsWith("+1")) return "United States";
  if (p.startsWith("+966") || p.startsWith("966")) return "Saudi Arabia";
  if (p.startsWith("+60") || p.startsWith("60")) return "Malaysia";
  if (p.startsWith("+90") || p.startsWith("90")) return "Turkey";
  if (p.startsWith("+968")) return "Oman";
  if (p.startsWith("+974")) return "Qatar";
  if (p.startsWith("+971")) return "United Arab Emirates";
  if (p.startsWith("+880") || p.startsWith("880") || p.startsWith("01")) return "Bangladesh";
  return "International (Meta Ad)";
}

async function main() {
  console.log("Starting import of Meta/Facebook leads into live database...");

  const leadsJson = JSON.parse(
    fs.readFileSync(
      "C:/Users/msr88/.gemini/antigravity/brain/4680ae22-2d07-4173-9d1a-5203c8974a5e/clean_fb_leads.json",
      "utf8"
    )
  );

  console.log(`Found ${leadsJson.length} leads in master JSON.`);

  let createdCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < leadsJson.length; i++) {
    const lead = leadsJson[i];
    const cleanPhone = (lead.phone || "").replace(/\s+/g, "");
    const cleanEmail = (lead.email || "").toLowerCase().trim();
    const cleanName = (lead.name || "Meta B2B Buyer").trim();
    const country = getCountryFromPhone(cleanPhone);
    const platform = (lead.platform || "fb").toUpperCase();
    const leadId = lead.id || `lead-${i + 1}`;

    const refNo = `EWC-META-${1000 + (i + 1)}`;

    // Check if duplicate exists by phone or email
    let existing = null;
    if (cleanPhone && cleanPhone.length > 6) {
      existing = await prisma.inquiry.findFirst({
        where: { phoneOrWhatsApp: cleanPhone },
      });
    }
    if (!existing && cleanEmail && cleanEmail.includes("@") && !cleanEmail.includes("example.com")) {
      existing = await prisma.inquiry.findFirst({
        where: { email: cleanEmail },
      });
    }

    if (existing) {
      skippedCount++;
      continue;
    }

    const createdDate = lead.created ? new Date(lead.created) : new Date();

    await prisma.inquiry.create({
      data: {
        referenceNo: refNo,
        status: "NEW",
        name: cleanName,
        companyName: `${cleanName} Trading / Scrap Import`,
        email: cleanEmail || `${cleanPhone ? cleanPhone.replace(/[^0-9]/g, "") : "lead"}@meta-inquiry.com`,
        phoneOrWhatsApp: cleanPhone || null,
        country: country,
        interestedCategory: "Electronic Circuit Boards & Processor Scrap",
        estimatedQty: "Commercial Wholesale Lot (1 - 20 MT)",
        message: `Inquiry received via Meta ${platform} Ad Form (${lead.form || "B2B RFQ Form"}). Meta Lead ID: ${leadId}`,
        adminNotes: `Source: Meta ${platform} Ads Campaign. Ready for WhatsApp quotation outreach.`,
        createdAt: isNaN(createdDate.getTime()) ? new Date() : createdDate,
      },
    });

    createdCount++;
  }

  console.log(`\nImport Summary:`);
  console.log(`✅ Successfully Created: ${createdCount} inquiries`);
  console.log(`⏭️ Skipped (Already existed): ${skippedCount}`);

  const totalInDb = await prisma.inquiry.count();
  console.log(`📊 Total Inquiries now in Database: ${totalInDb}`);
}

main()
  .catch((err) => {
    console.error("Import error:", err);
  })
  .finally(() => {
    prisma.$disconnect();
  });
