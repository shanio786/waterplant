import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

// ─── Per-customer company config (baked into the build) ──────────────────────
// Read company.config.json at build time. The plaintext devPassword NEVER
// enters the bundle — only its SHA-256 hash is injected — so the app cannot
// leak it. These values seed the DB and cannot be changed by the customer.
function loadCompanyConfig() {
  const defaults = {
    companyName: "Water Plant",
    phone: "",
    address: "",
    city: "",
    footerNote: "Thank you for your business!",
  };
  try {
    const raw = fs.readFileSync(
      path.resolve(import.meta.dirname, "company.config.json"),
      "utf8",
    );
    const cfg = JSON.parse(raw);
    const merged = { ...defaults, ...cfg };
    const devPasswordHash = merged.devPassword
      ? crypto.createHash("sha256").update(String(merged.devPassword)).digest("hex")
      : null;
    return {
      companyName: merged.companyName,
      phone: merged.phone,
      address: merged.address,
      city: merged.city,
      footerNote: merged.footerNote,
      devPasswordHash,
    };
  } catch {
    return { ...defaults, devPasswordHash: null };
  }
}
const companyConfig = loadCompanyConfig();

const isElectronBuild = process.env.ELECTRON_BUILD === "true";
const rawPort = process.env.PORT;
const basePath = process.env.BASE_PATH;

if (!isElectronBuild && !rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort || "5173");

if (!isElectronBuild && (Number.isNaN(port) || port <= 0)) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

if (!isElectronBuild && !basePath) {
  throw new Error(
    "BASE_PATH environment variable is required but was not provided.",
  );
}

export default defineConfig({
  base: isElectronBuild ? "./" : (basePath ?? "/"),
  define: {
    __COMPANY_CONFIG__: JSON.stringify(companyConfig),
  },
  plugins: [
    react(),
    tailwindcss(),
    ...(isElectronBuild ? [] : [runtimeErrorOverlay()]),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, ".."),
            }),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, isElectronBuild ? "dist" : "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
