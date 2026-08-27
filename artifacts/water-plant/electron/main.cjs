const { app, BrowserWindow, shell, dialog, ipcMain } = require("electron");
const path = require("path");
const os = require("os");
const fs = require("fs");
const crypto = require("crypto");

const isDev = process.env.NODE_ENV === "development";

// ─── Portable Data Folder (next to EXE) ──────────────────────────────────────
// electron-builder portable apps extract to TEMP — use PORTABLE_EXECUTABLE_DIR
// to get the real folder where the .exe was double-clicked from.
if (!isDev) {
  try {
    const exeDir =
      process.env.PORTABLE_EXECUTABLE_DIR ||   // set by electron-builder portable wrapper
      path.dirname(process.execPath) ||         // fallback
      path.dirname(app.getPath("exe"));
    const dataDir = path.join(exeDir, "WaterPlantData");
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    app.setPath("userData", dataDir);
  } catch (e) {
    // fall back to default AppData if path cannot be set
  }
}
// ─────────────────────────────────────────────────────────────────────────────

// ─── Secret Key (change this to your own secret before distributing) ──────────
const SECRET_KEY = "DEVORIA-TECH-WPM-2026-SECRET-XK9";
// ─────────────────────────────────────────────────────────────────────────────

// ─── Activation Plans ────────────────────────────────────────────────────────
// The plan token is baked into the activation code, so a TRIAL code and a
// LIFETIME code for the same machine are different strings and cannot be swapped.
//   days: 0  → never expires (lifetime)
//   days: N  → expires N days after activation
const PLANS = {
  LIFETIME: { days: 0 },
  TRIAL3: { days: 3 },
};
const PLAN_ORDER = ["LIFETIME", "TRIAL3"]; // check lifetime first
// Small tolerance (ms) so normal NTP time corrections aren't seen as tampering.
const CLOCK_SKEW_MS = 60 * 1000;
// ─────────────────────────────────────────────────────────────────────────────

// ─── Machine ID Generation ───────────────────────────────────────────────────
// Uses only STABLE hardware traits so the ID doesn't change when the PC is
// renamed, a VPN/USB-WiFi/VM adapter comes and goes, etc. Virtual and
// locally-administered MAC addresses are filtered out.
function isVirtualMac(mac) {
  if (!mac || mac === "00:00:00:00:00:00") return true;
  const firstOctet = parseInt(mac.split(":")[0], 16);
  // Locally-administered bit (0x02) set → usually VPN / virtual / randomised.
  if (!Number.isNaN(firstOctet) && (firstOctet & 0x02)) return true;
  return false;
}

function getRawMachineId() {
  const interfaces = os.networkInterfaces();
  const macs = [];
  for (const iface of Object.values(interfaces)) {
    for (const info of iface) {
      if (!info.internal && info.mac && !isVirtualMac(info.mac)) {
        macs.push(info.mac.toLowerCase());
      }
    }
  }
  macs.sort();
  // Only the single most-stable (lowest) physical MAC — adding/removing other
  // adapters no longer changes the fingerprint.
  const primaryMac = macs[0] || "";
  const raw = [
    os.cpus()[0]?.model || "",
    primaryMac,
    os.platform(),
    os.arch(),
  ].join("|");
  return crypto.createHash("sha256").update(raw).digest("hex").toUpperCase();
}

// Display format: XXXX-XXXX-XXXX-XXXX (first 16 chars, grouped)
function formatId(hash) {
  return hash.slice(0, 16).match(/.{4}/g).join("-");
}

// Generate expected activation code from machine ID + plan token.
function generateActivationCode(machineId, plan) {
  return crypto
    .createHmac("sha256", SECRET_KEY)
    .update(`${machineId}|${plan}`)
    .digest("hex")
    .toUpperCase()
    .slice(0, 16)
    .match(/.{4}/g)
    .join("-");
}

// Normalise a code (or expected code) to 16 bare uppercase chars for comparison.
function normalizeCode(code) {
  return (code || "").replace(/[-\s]/g, "").toUpperCase().slice(0, 16);
}

// Return the plan token whose code matches the input, or null.
function matchPlan(idForCode, inputCode) {
  const input = normalizeCode(inputCode);
  if (input.length < 16) return null;
  for (const plan of PLAN_ORDER) {
    if (input === normalizeCode(generateActivationCode(idForCode, plan))) {
      return plan;
    }
  }
  return null;
}
// ─────────────────────────────────────────────────────────────────────────────

// ─── License File ────────────────────────────────────────────────────────────
function getLicensePath() {
  return path.join(app.getPath("userData"), "activation.dat");
}

function readLicense() {
  const p = getLicensePath();
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

function saveLicense(data) {
  fs.writeFileSync(getLicensePath(), JSON.stringify(data), "utf8");
}

// ─── Trial registry (survives deleting the data folder) ──────────────────────
// Stored in the OS roaming profile, NOT next to the .exe, so deleting the
// WaterPlantData folder cannot hand the user a fresh trial. Keyed by machine id.
function getMarkerPath() {
  return path.join(app.getPath("appData"), "WPMSecure", "reg.dat");
}
function readMarker() {
  try {
    return JSON.parse(fs.readFileSync(getMarkerPath(), "utf8")) || {};
  } catch {
    return {};
  }
}
function writeMarker(map) {
  try {
    const dir = path.dirname(getMarkerPath());
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(getMarkerPath(), JSON.stringify(map), "utf8");
  } catch {
    /* non-fatal */
  }
}

function checkActivation() {
  // Bypass only in a real (unpackaged) dev run — a shipped .exe can't be
  // unlocked just by setting NODE_ENV=development.
  if (isDev && !app.isPackaged) return { activated: true };

  const rawId = getRawMachineId();
  const displayId = formatId(rawId);
  const idForCode = displayId.replace(/-/g, "");
  const license = readLicense();

  if (!license) {
    return { activated: false, rawId, displayId };
  }

  // 1) Re-derive the code for the stored plan. This fails if the license was
  //    copied to another machine (different machine ID) or hand-edited.
  const plan = PLANS[license.plan] ? license.plan : null;
  if (!plan) {
    return { activated: false, rawId, displayId, reason: "invalid" };
  }
  const expected = normalizeCode(generateActivationCode(idForCode, plan));
  if (normalizeCode(license.code) !== expected) {
    return { activated: false, rawId, displayId, reason: "invalid" };
  }

  // 2) Lifetime → always valid.
  if (PLANS[plan].days === 0) {
    return { activated: true, rawId, displayId, plan };
  }

  // 3) Trial → enforce expiry + detect clock roll-back.
  const now = Date.now();
  const marker = readMarker();
  const prior = marker[idForCode];

  // Take the strongest evidence from both the license file and the registry,
  // so editing/deleting the license file cannot extend the trial.
  let expiresAt = Number(license.expiresAt) || 0;
  let lastSeen = Number(license.lastSeen) || 0;
  if (prior) {
    if (prior.expiresAt) expiresAt = expiresAt ? Math.min(expiresAt, prior.expiresAt) : prior.expiresAt;
    if (prior.lastSeen) lastSeen = Math.max(lastSeen, prior.lastSeen);
  }

  // Clock pushed back beyond tolerance → treat trial as finished.
  if (lastSeen && now < lastSeen - CLOCK_SKEW_MS) {
    return { activated: false, rawId, displayId, plan, reason: "expired" };
  }

  if (now >= expiresAt) {
    return { activated: false, rawId, displayId, plan, reason: "expired" };
  }

  // Still valid — advance the tamper-detection watermark in both places.
  const newLastSeen = Math.max(now, lastSeen);
  try {
    saveLicense({ ...license, expiresAt, lastSeen: newLastSeen });
  } catch {
    /* non-fatal */
  }
  marker[idForCode] = {
    plan,
    activatedAt: prior?.activatedAt || license.activatedAt || now,
    expiresAt,
    lastSeen: newLastSeen,
  };
  writeMarker(marker);
  const daysLeft = Math.max(0, Math.ceil((expiresAt - now) / 86400000));
  return { activated: true, rawId, displayId, plan, expiresAt, daysLeft };
}
// ─────────────────────────────────────────────────────────────────────────────

let mainWindow;
let activationStatus = { activated: false };

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: "Water Plant Manager",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
      webSecurity: true,
    },
    icon: path.join(__dirname, "../public/icon.png"),
    autoHideMenuBar: true,
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:21762/");
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(__dirname, "../dist/index.html");
    mainWindow.loadFile(indexPath);

    mainWindow.webContents.on("did-finish-load", () => {
      try {
        const cssPath = path.join(__dirname, "tailwind.css");
        if (fs.existsSync(cssPath)) {
          const cssContent = fs.readFileSync(cssPath, "utf-8");
          mainWindow.webContents.insertCSS(cssContent);
        }
      } catch (e) {
        // CSS injection failed
      }
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────
ipcMain.handle("get-machine-status", () => {
  return activationStatus;
});

ipcMain.handle("submit-activation", (_event, inputCode) => {
  if (!activationStatus.displayId) return { success: false, message: "Machine ID not available" };

  const idForCode = activationStatus.displayId.replace(/-/g, "");
  const plan = matchPlan(idForCode, inputCode);

  if (!plan) {
    return { success: false, message: "Invalid activation code. Please contact Devoria Tech." };
  }

  const now = Date.now();
  const days = PLANS[plan].days;
  let activatedAt = now;
  let expiresAt = days > 0 ? now + days * 86400000 : null;

  // Trial: if this machine already used a trial, restore its ORIGINAL expiry
  // instead of granting a fresh window — deleting the data folder no longer
  // resets the 3 days.
  if (days > 0) {
    const marker = readMarker();
    const prior = marker[idForCode];
    if (prior && prior.expiresAt) {
      if (now >= prior.expiresAt) {
        return { success: false, message: "Trial pehle hi khatam ho chuka hai. Lifetime code ke liye Devoria Tech se rabta karein." };
      }
      activatedAt = prior.activatedAt || now;
      expiresAt = prior.expiresAt;
    } else {
      marker[idForCode] = { plan, activatedAt, expiresAt, lastSeen: now };
      writeMarker(marker);
    }
  }

  const license = {
    machineId: activationStatus.rawId,
    code: inputCode,
    plan,
    activatedAt,
    lastSeen: now,
    expiresAt,
  };

  try {
    saveLicense(license);
  } catch (e) {
    return { success: false, message: "Could not save activation. Please run as administrator." };
  }

  const daysLeft = days > 0 ? Math.max(0, Math.ceil((expiresAt - now) / 86400000)) : undefined;
  activationStatus = {
    ...activationStatus,
    activated: true,
    plan,
    expiresAt: license.expiresAt,
    daysLeft,
    reason: undefined,
  };
  return { success: true, plan, daysLeft };
});

// Write an automatic backup next to the data folder; keep the latest 14.
ipcMain.handle("save-auto-backup", (_event, json) => {
  try {
    const dir = path.join(app.getPath("userData"), "backups");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(path.join(dir, `auto-backup-${stamp}.json`), json, "utf8");
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith("auto-backup-") && f.endsWith(".json"))
      .sort();
    while (files.length > 14) {
      const old = files.shift();
      try { fs.unlinkSync(path.join(dir, old)); } catch { /* ignore */ }
    }
    return { success: true };
  } catch (e) {
    return { success: false, message: String((e && e.message) || e) };
  }
});
// ─────────────────────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  activationStatus = checkActivation();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
