/**
 * Devoria Tech — Activation Code Generator
 *
 * Usage:
 *   node generate-activation.cjs <MACHINE-ID> [trial|lifetime]
 *
 * Plan chhoड़ dein to trial aur lifetime dono codes mil jayenge.
 */

const crypto = require("crypto");

// ⚠️ Must match SECRET_KEY in electron/main.cjs
const SECRET_KEY = "DEVORIA-TECH-WPM-2026-SECRET-XK9";

// Plan tokens must match the PLANS keys in electron/main.cjs
const PLAN_TOKENS = {
  trial: "TRIAL3",
  "3": "TRIAL3",
  trial3: "TRIAL3",
  lifetime: "LIFETIME",
  life: "LIFETIME",
  full: "LIFETIME",
};

function makeCode(idForCode, planToken) {
  return crypto
    .createHmac("sha256", SECRET_KEY)
    .update(`${idForCode}|${planToken}`)
    .digest("hex")
    .toUpperCase()
    .slice(0, 16)
    .match(/.{4}/g)
    .join("-");
}

const input = process.argv[2];
const planArg = (process.argv[3] || "").toLowerCase();

if (!input) {
  console.log("\n❌ Machine ID dena zaroori hai!");
  console.log("\nUsage:");
  console.log("  node generate-activation.cjs <MACHINE-ID> [trial|lifetime]\n");
  process.exit(1);
}

const idForCode = input.replace(/[-\s]/g, "").toUpperCase();

console.log("\n✅ Activation Code(s):");
console.log("━".repeat(40));
console.log(`   Machine ID : ${input.toUpperCase()}`);

if (!planArg) {
  console.log(`   Trial (3d) : ${makeCode(idForCode, "TRIAL3")}`);
  console.log(`   Lifetime   : ${makeCode(idForCode, "LIFETIME")}`);
} else {
  const token = PLAN_TOKENS[planArg];
  if (!token) {
    console.log(`\n   ❌ Ghalat plan: ${planArg} (use: trial | lifetime)\n`);
    process.exit(1);
  }
  const label = token === "TRIAL3" ? "Trial (3d)" : "Lifetime ";
  console.log(`   ${label} : ${makeCode(idForCode, token)}`);
}

console.log("━".repeat(40));
console.log("\nYeh code client ko WhatsApp pe bhej dein.\n");
