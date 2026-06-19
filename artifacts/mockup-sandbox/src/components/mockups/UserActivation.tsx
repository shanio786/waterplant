import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const DEMO_MACHINE_ID = "65CD-0973-9A1D-FFBF";

export default function UserActivation() {
  const [activationCode, setActivationCode] = useState("");
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(DEMO_MACHINE_ID).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function handleActivate() {
    if (!activationCode.trim()) return;

    try {
      const res = await fetch("/api/verify-activation-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machineId: DEMO_MACHINE_ID,
          activationCode: activationCode.trim(),
        }),
      });
      const data = (await res.json()) as { valid: boolean };
      setStatus(data.valid ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  function handleCodeInput(e: React.ChangeEvent<HTMLInputElement>) {
    let val = e.target.value.replace(/[^A-Fa-f0-9-]/g, "").toUpperCase();
    // Auto-insert dashes at positions 4, 9, 14
    val = val.replace(/-/g, "");
    if (val.length > 4) val = val.slice(0, 4) + "-" + val.slice(4);
    if (val.length > 9) val = val.slice(0, 9) + "-" + val.slice(9);
    if (val.length > 14) val = val.slice(0, 14) + "-" + val.slice(14);
    if (val.length > 19) val = val.slice(0, 19);
    setActivationCode(val);
    setStatus("idle");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8 shadow-xl border-0 bg-white rounded-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">WaterPlant</h1>
            <p className="text-xs text-slate-400">Software Activation</p>
          </div>
        </div>

        {/* Machine ID Section */}
        <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <svg
              className="w-4 h-4 text-blue-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="10" strokeWidth={2} />
              <path
                strokeLinecap="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01"
              />
            </svg>
            <span className="text-sm font-semibold text-slate-600">
              Your Machine ID
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-3">
            Share this ID with Deverra Tech to receive your activation code.
          </p>
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3">
            <span className="font-mono text-lg font-bold tracking-widest text-blue-600">
              {DEMO_MACHINE_ID}
            </span>
            <button
              onClick={handleCopy}
              className="ml-3 text-slate-400 hover:text-blue-500 transition-colors"
              title="Copy"
            >
              {copied ? (
                <svg
                  className="w-5 h-5 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <rect
                    x="9"
                    y="9"
                    width="13"
                    height="13"
                    rx="2"
                    ry="2"
                    strokeWidth={2}
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Activation Code Section */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Activation Code
          </label>
          <Input
            value={activationCode}
            onChange={handleCodeInput}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className={`font-mono text-center tracking-widest text-base h-12 border-2 ${
              status === "success"
                ? "border-green-400 focus-visible:ring-green-300"
                : status === "error"
                  ? "border-red-400 focus-visible:ring-red-300"
                  : "border-slate-200"
            }`}
            maxLength={19}
          />
          {status === "success" && (
            <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Software activated successfully!
            </p>
          )}
          {status === "error" && (
            <p className="mt-2 text-sm text-red-500 flex items-center gap-1">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              Invalid activation code. Please check and try again.
            </p>
          )}
        </div>

        <Button
          onClick={handleActivate}
          disabled={activationCode.length < 19}
          className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl"
        >
          Activate Software
        </Button>

        <div className="mt-6 text-center">
          <Badge variant="outline" className="text-xs text-slate-400">
            Deverra Tech &mdash; Licensed Software
          </Badge>
        </div>
      </Card>
    </div>
  );
}
