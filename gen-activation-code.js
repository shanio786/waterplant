const crypto = require("crypto");

// ⚠️ Must match SECRET_KEY in artifacts/water-plant/electron/main.cjs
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

const machineId = process.argv[2];
const planArg = (process.argv[3] || "").toLowerCase();

if (!machineId) {
  console.log("==================================================");
  console.log("  Water Plant Manager - Activation Code Generator");
  console.log("  Devoria Tech");
  console.log("==================================================");
  console.log("");
  console.log("Usage:");
  console.log("  node gen-activation-code.js <MACHINE-ID> [trial|lifetime]");
  console.log("");
  console.log("Examples:");
  console.log("  node gen-activation-code.js CC78-BA14-4F40-C7A9 trial");
  console.log("  node gen-activation-code.js CC78-BA14-4F40-C7A9 lifetime");
  console.log("  node gen-activation-code.js CC78-BA14-4F40-C7A9         (dono codes)");
  process.exit(1);
}

const idForCode = machineId.replace(/[-\s]/g, "").toUpperCase();

console.log("");
console.log("==================================================");
console.log("  Machine ID  :", machineId.toUpperCase());
console.log("==================================================");

if (!planArg) {
  // No plan given → print both so you can pick.
  console.log("  Trial (3 din)   :", makeCode(idForCode, "TRIAL3"));
  console.log("  Lifetime        :", makeCode(idForCode, "LIFETIME"));
} else {
  const token = PLAN_TOKENS[planArg];
  if (!token) {
    console.log("");
    console.log("  ❌ Ghalat plan:", planArg, "(use: trial | lifetime)");
    process.exit(1);
  }
  const label = token === "TRIAL3" ? "Trial (3 din)" : "Lifetime";
  console.log(`  ${label}  :`, makeCode(idForCode, token));
}

console.log("==================================================");
console.log("");
console.log("Yeh code customer ko de dein.");
