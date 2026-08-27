import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/db";
import { KeyRound, Lock, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";

type Status = {
  activated?: boolean;
  displayId?: string;
  plan?: string;
  daysLeft?: number;
};

export default function License() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<Status | null>(null);
  const [code, setCode] = useState("");
  const [resetData, setResetData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const api = (window as any).electronAPI;

  useEffect(() => {
    if (api?.getMachineStatus) api.getMachineStatus().then((s: Status) => setStatus(s));
  }, []);

  if (user?.role !== "dev") {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
        <Lock className="h-10 w-10 mb-3 opacity-40" />
        <p className="text-sm">صرف Developer account license change کر سکتا ہے</p>
      </div>
    );
  }

  function formatInput(val: string) {
    const clean = val.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    return clean.match(/.{1,4}/g)?.join("-") || clean;
  }

  async function handleActivate() {
    setError("");
    if (!api?.submitActivation) {
      setError("Yeh sirf desktop app (exe) mein kaam karta hai.");
      return;
    }
    if (code.replace(/-/g, "").length < 16) {
      setError("Poora code daalein (16 characters).");
      return;
    }
    if (resetData) {
      const ok = window.confirm(
        "PAKKA? Saara mojooda data (customers, invoices, stock sab) HAMESHA ke liye delete ho jayega aur app fresh ho jayegi. Yeh wapas nahi aayega."
      );
      if (!ok) return;
    }
    setLoading(true);
    const res = await api.submitActivation(code);
    if (!res?.success) {
      setLoading(false);
      setError(res?.message || "Ghalat code. Dobara check karein.");
      return;
    }

    if (resetData) {
      // Fresh start: wipe the whole database, then reload to re-seed defaults.
      try {
        await db.delete();
      } catch {
        /* ignore */
      }
      window.location.reload();
      return;
    }

    setLoading(false);
    const planLabel = res.plan === "LIFETIME" ? "Lifetime (hamesha)" : `Trial (${res.daysLeft} din)`;
    toast({ title: "License activate ho gaya", description: planLabel });
    setCode("");
    if (api.getMachineStatus) api.getMachineStatus().then((s: Status) => setStatus(s));
  }

  const currentPlan =
    status?.plan === "LIFETIME"
      ? "Lifetime — hamesha ke liye"
      : status?.plan
      ? `Trial — ${status?.daysLeft ?? 0} din baaki`
      : status?.activated
      ? "Activated"
      : "Activate nahi hai";

  return (
    <div className="space-y-6 max-w-xl" data-testid="page-license">
      <div>
        <h1 className="text-2xl font-bold">License / Activation</h1>
        <p className="text-sm text-muted-foreground">Trial ya Lifetime code yahan se lagayein</p>
      </div>

      {/* Current status */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Mojooda License
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Plan</span>
            <span className="font-semibold">{currentPlan}</span>
          </div>
          {status?.displayId && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Machine ID</span>
              <span className="font-mono font-medium">{status.displayId}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Apply new code */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            Naya Code Lagayein
          </CardTitle>
          <CardDescription className="text-xs">
            Trial (3 din) ya Lifetime — app khud pehchan legi ke code kaunsa hai.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Activation Code</Label>
            <Input
              value={code}
              onChange={(e) => { setCode(formatInput(e.target.value)); setError(""); }}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="font-mono text-center tracking-widest"
              maxLength={19}
              data-testid="input-license-code"
            />
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 cursor-pointer">
            <Checkbox
              checked={resetData}
              onCheckedChange={(v) => setResetData(v === true)}
              className="mt-0.5"
              data-testid="checkbox-reset-data"
            />
            <span className="text-xs text-amber-800">
              <strong>Fresh start</strong> — code lagate waqt saara purana/demo data delete kar dein
              (naye customer ko saaf app dene ke liye).
            </span>
          </label>

          {error && (
            <div className="flex items-center gap-2 text-xs text-destructive bg-red-50 border border-red-200 rounded-lg p-2.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </div>
          )}

          <Button onClick={handleActivate} disabled={loading} className="w-full" data-testid="button-apply-license">
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Lagaya ja raha hai...</> : "Code Lagayein"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
