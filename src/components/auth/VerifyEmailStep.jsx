import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function VerifyEmailStep({ email, code, onCodeChange, onVerify, onResend, onBack, error, loading }) {
  return (
    <>
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-primary">{email}</span>. It expires in 10
          minutes.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mb-6 flex justify-center">
        <InputOTP maxLength={6} value={code} onChange={onCodeChange} autoFocus autoComplete="one-time-code">
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <Button className="h-12 w-full font-medium" onClick={onVerify} disabled={loading || code.length < 6}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Verifying...
          </>
        ) : (
          "Verify and continue"
        )}
      </Button>

      <div className="mt-5 space-y-3 text-center text-sm text-muted-foreground">
        <p>
          Didn't receive the code?{" "}
          <button type="button" onClick={onResend} className="font-medium text-primary hover:underline">
            Send it again
          </button>
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Use a different email address
        </button>
      </div>
    </>
  );
}