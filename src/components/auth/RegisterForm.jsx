import { Check, Loader2, Lock, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PasswordInput from "@/components/PasswordInput";
import GoogleIcon from "@/components/GoogleIcon";
import { cn } from "@/lib/utils";

export default function RegisterForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmChange,
  onSubmit,
  onGoogle,
  error,
  loading,
  invitation,
}) {
  const lockedEmail = Boolean(invitation?.email);
  const longEnough = password.length >= 8;
  const matches = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <>
      {invitation && (
        <div className="mb-5 rounded-xl border border-accent/40 bg-accent/10 p-4">
          <p className="text-sm font-semibold text-primary">You are joining the caregiver team</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Register with <span className="font-medium text-primary">{invitation.email}</span> to activate your
            invited access.
          </p>
        </div>
      )}

      <Button
        variant="outline"
        className="h-12 w-full text-sm font-medium"
        onClick={onGoogle}
        disabled={loading}
        type="button"
      >
        <GoogleIcon className="mr-2 h-5 w-5" />
        Continue with Google
      </Button>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">or sign up with email</span>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-semibold">
            Email address
          </Label>
          <div className="relative">
            <Mail
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              placeholder="you@example.com"
              value={email}
              readOnly={lockedEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              className={cn("h-12 pl-10 text-base", lockedEmail && "bg-muted/60")}
              required
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {lockedEmail
              ? "This address came from your invitation and cannot be changed."
              : "Use the address you check most often. We send your verification code there."}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-semibold">
            Password
          </Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
          />
          <p
            className={cn(
              "flex items-center gap-1.5 text-xs",
              longEnough ? "text-emerald-600" : "text-muted-foreground"
            )}
          >
            <Check className={cn("h-3.5 w-3.5", !longEnough && "opacity-40")} aria-hidden="true" />
            At least 8 characters
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm" className="text-sm font-semibold">
            Confirm password
          </Label>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => onConfirmChange(e.target.value)}
          />
          {confirmPassword.length > 0 && (
            <p
              className={cn(
                "flex items-center gap-1.5 text-xs",
                matches ? "text-emerald-600" : "text-destructive"
              )}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {matches ? "Passwords match" : "Passwords do not match yet"}
            </p>
          )}
        </div>

        <Button type="submit" className="h-12 w-full font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus className="mr-2 h-4 w-4" />
              Create my account
            </>
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Next you will enter a 6-digit code we email you.
        </p>
      </form>
    </>
  );
}