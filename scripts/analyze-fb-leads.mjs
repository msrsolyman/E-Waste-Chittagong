import fs from "fs";
import path from "path";

const dir = "C:/Users/msr88/.gemini/antigravity/brain/4680ae22-2d07-4173-9d1a-5203c8974a5e/extracted_leads";
const files = fs.readdirSync(dir);

function parseCsvSimple(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    let inQuotes = false;
    let token = "";
    const fields = [];

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        fields.push(token.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
        token = "";
      } else {
        token += ch;
      }
    }
    fields.push(token.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));

    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = fields[idx] || "";
    });
    records.push(obj);
  }
  return records;
}

const allLeads = [];

files.forEach((f) => {
  const filePath = path.join(dir, f);
  const records = parseCsvSimple(filePath);
  console.log(`File: ${f} -> ${records.length} records`);
  records.forEach((r) => {
    allLeads.push({
      ...r,
      _sourceFile: f,
    });
  });
});

console.log(`\nTotal Raw Records Across All Files: ${allLeads.length}`);

// Deduplicate by phone or email
const uniqueMap = new Map();
allLeads.forEach((lead) => {
  const phone = (lead.phone_number || lead.Phone || lead["WhatsApp number"] || "").replace(/\s+/g, "");
  const email = (lead.email || lead.Email || "").toLowerCase().trim();
  const name = lead.full_name || lead.Name || "";
  const key = phone || email || name;
  if (key && !uniqueMap.has(key)) {
    uniqueMap.set(key, {
      id: lead.id || "",
      created: lead.created_time || lead.Created || "",
      name: name,
      email: email,
      phone: phone,
      platform: lead.platform || lead.Channel || "Meta Ads",
      form: lead.form_name || lead.Form || lead._sourceFile,
    });
  }
});

const uniqueLeads = Array.from(uniqueMap.values());
console.log(`Total Unique Verified Leads: ${uniqueLeads.length}\n`);

// Analyze Countries by Phone Code
const countryTally = {};
const platformTally = {};

uniqueLeads.forEach((l) => {
  const p = l.phone;
  let country = "Unknown / Email Only";
  if (p.startsWith("+92") || p.startsWith("92")) country = "Pakistan (+92)";
  else if (p.startsWith("+91") || p.startsWith("91")) country = "India (+91)";
  else if (p.startsWith("+880") || p.startsWith("880") || p.startsWith("01")) country = "Bangladesh (+880)";
  else if (p.startsWith("+971") || p.startsWith("971")) country = "UAE (+971)";
  else if (p.startsWith("+966") || p.startsWith("966")) country = "Saudi Arabia (+966)";
  else if (p.startsWith("+1")) country = "USA / Canada (+1)";
  else if (p.startsWith("+44")) country = "UK (+44)";
  else if (p.startsWith("+234")) country = "Nigeria (+234)";
  else if (p.startsWith("+20")) country = "Egypt (+20)";
  else if (p.startsWith("+90")) country = "Turkey (+90)";
  else if (p.startsWith("+968")) country = "Oman (+968)";
  else if (p.startsWith("+974")) country = "Qatar (+974)";
  else if (p.startsWith("+965")) country = "Kuwait (+965)";
  else if (p.startsWith("+60")) country = "Malaysia (+60)";
  else if (p.startsWith("+62")) country = "Indonesia (+62)";
  else if (p.startsWith("+49")) country = "Germany (+49)";
  else if (p.startsWith("+39")) country = "Italy (+39)";
  else if (p.startsWith("+254")) country = "Kenya (+254)";
  else if (p.startsWith("+233")) country = "Ghana (+233)";
  else if (p) country = "Other (" + p.slice(0, 4) + ")";

  countryTally[country] = (countryTally[country] || 0) + 1;
  const plat = l.platform || "Other";
  platformTally[plat] = (platformTally[plat] || 0) + 1;
});

console.log("=== COUNTRY BREAKDOWN ===");
console.table(countryTally);

console.log("\n=== PLATFORM BREAKDOWN ===");
console.table(platformTally);

// First 10 Leads Sample
console.log("\n=== FIRST 10 LEADS PREVIEW ===");
console.log(JSON.stringify(uniqueLeads.slice(0, 10), null, 2));

// Save Cleaned Master Leads JSON for easy import into website database or CSV export
fs.writeFileSync(
  "C:/Users/msr88/.gemini/antigravity/brain/4680ae22-2d07-4173-9d1a-5203c8974a5e/clean_fb_leads.json",
  JSON.stringify(uniqueLeads, null, 2)
);
console.log("\nSaved clean master leads to clean_fb_leads.json!");
