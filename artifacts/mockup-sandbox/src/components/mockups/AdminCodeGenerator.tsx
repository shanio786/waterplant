import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface GenerateResult {
  machineId: string;
  activationCode: string;
}

export default function AdminCodeGenerator() {
  const [machineId, setMachineId] = useState("");
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleMachineIdInput(e: React.ChangeEvent<HTMLInputElement>) {
    let val = e.target.value.replace(/[^A-Fa-f0-9-]/g, "").toUpperCase();
    val = val.replace(/-/g, "");
    if (val.length > 4) val = val.slice(0, 4) + "-" + val.slice(4);
    if (val.length > 9) val = val.slice(0, 9) + "-" + val.slice(9);
    if (val.length > 14) val = val.slice(0, 14) + "-" + val.slice(14);
    if (val.length > 19) val = val.slice(0, 19);
    setMachineId(val);
    setResult(null);
    setError("");
  }

  async function handleGenerate() {
    if (machineId.length < 19) return;
    setLoading(true);
    setResult(null);
    setError("");

    try {
      const res = await fetch("/api/generate-activation-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ machineId }),
      });
      const data = await res.json() as GenerateResult & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to generate code");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!result) return;
    navigator.clipboard.writeText(result.activationCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-6">
      <Card className="w-full max-w-lg p-8 shadow-2xl border-0 bg-slate-800 rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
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
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                Activation Code Generator
              </h1>
              <p className="text-xs text-slate-400">Deverra Tech &mdash; Admin Panel</p>
            </div>
          </div>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">
            Admin
          </Badge>
        </div>

        {/* Machine ID Input */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            Customer Machine ID
          </label>
          <p className="text-xs text-slate-500 mb-3">
            Enter the Machine ID provided by the customer.
          </p>
          <Input
            value={machineId}
            onChange={handleMachineIdInput}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className="font-mono text-center tracking-widest text-base h-12 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
            maxLength={19}
          />
        </div>

        <Button
          onClick={handleGenerate}
          disabled={machineId.length < 19 || loading}
          className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl mb-6 disabled:opacity-40"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg
                className="w-4 h-4 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Generating...
            </span>
          ) : (
            "Generate Activation Code"
          )}
        </Button>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="p-5 bg-slate-700/60 border border-emerald-500/30 rounded-xl">
            <div className="flex items-center gap-2 mb-4">
              <svg
                className="w-4 h-4 text-emerald-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm font-semibold text-emerald-400">
                Code Generated
              </span>
            </div>

            <div className="mb-3">
              <p className="text-xs text-slate-400 mb-1">Machine ID</p>
              <p className="font-mono text-sm text-slate-300 tracking-wider">
                {result.machineId}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-2">Activation Code</p>
              <div className="flex items-center justify-between bg-slate-800 rounded-lg px-4 py-3 border border-slate-600">
                <span className="font-mono text-xl font-bold tracking-widest text-emerald-400">
                  {result.activationCode}
                </span>
                <button
                  onClick={handleCopy}
                  className="ml-3 text-slate-400 hover:text-emerald-400 transition-colors"
                  title="Copy activation code"
                >
                  {copied ? (
                    <svg
                      className="w-5 h-5 text-emerald-400"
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
              <p className="text-xs text-slate-500 mt-2">
                Share this code with the customer to activate their software.
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
