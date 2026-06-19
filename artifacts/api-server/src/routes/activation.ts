import { Router, type IRouter } from "express";
import crypto from "crypto";

const router: IRouter = Router();

const SECRET_KEY = "deverra-tech-waterplant-secret-2024";

function generateActivationCode(machineId: string): string {
  const normalized = machineId.toUpperCase().replace(/[^A-F0-9]/g, "");
  const hmac = crypto.createHmac("sha256", SECRET_KEY);
  hmac.update(normalized);
  const hash = hmac.digest("hex").toUpperCase();
  return `${hash.slice(0, 4)}-${hash.slice(4, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}`;
}

function isValidMachineId(machineId: string): boolean {
  return /^[A-Fa-f0-9]{4}-[A-Fa-f0-9]{4}-[A-Fa-f0-9]{4}-[A-Fa-f0-9]{4}$/.test(
    machineId,
  );
}

router.post("/generate-activation-code", (req, res) => {
  const { machineId } = req.body as { machineId?: string };

  if (!machineId || !isValidMachineId(machineId)) {
    res.status(400).json({
      error: "Invalid Machine ID. Format must be XXXX-XXXX-XXXX-XXXX (hex)",
    });
    return;
  }

  const activationCode = generateActivationCode(machineId);
  res.json({ machineId: machineId.toUpperCase(), activationCode });
});

router.post("/verify-activation-code", (req, res) => {
  const { machineId, activationCode } = req.body as {
    machineId?: string;
    activationCode?: string;
  };

  if (!machineId || !isValidMachineId(machineId)) {
    res.status(400).json({ valid: false, error: "Invalid Machine ID format" });
    return;
  }

  if (!activationCode) {
    res.status(400).json({ valid: false, error: "Activation code required" });
    return;
  }

  const expected = generateActivationCode(machineId);
  const valid =
    expected.toUpperCase() === activationCode.toUpperCase().trim();

  res.json({ valid });
});

export default router;
