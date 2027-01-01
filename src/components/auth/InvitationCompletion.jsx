import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AuthLayout from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { completeRegistration } from "@/components/auth/registrationInvite";

export default function InvitationCompletion({ invitation, returnTo, resumePath }) {
  const started = useRef(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const activate = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const destination = await completeRegistration(invitation, returnTo);
      window.location.replace(destination);
    } catch (err) {
      setError(err?.response?.data?.error || err?.data?.error || err.message || "Could not activate your access. Please try again.");
      setBusy(false);
    }
  }, [invitation, returnTo]);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    activate();
  }, [activate]);
  return (
    <AuthLayout icon={UserPlus} title={invitation ? "Activating your invitation" : "Finishing registration"} subtitle={invitation?.email ? `Use the account for ${invitation.email}` : "Preparing your account access"}>
      {busy ? <div role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Please wait...</div> : <div className="space-y-4">
        <p role="alert" className="text-sm text-destructive">{error}</p>
        <Button className="w-full" onClick={activate}>Try again</Button>
        <Button variant="outline" className="w-full" onClick={() => base44.auth.logout(new URL(resumePath, window.location.origin).href)}>Sign in with a different account</Button>
      </div>}
    </AuthLayout>
  );
}