import { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { safeReturnTo } from "@/lib/authReturnTo";
import { signInWithProvider } from "@/lib/authMfaFlow";
import MfaFlow from "@/components/MfaFlow";
import { MfaScreen } from "@/components/MfaParts";
import InvitationCompletion from "@/components/auth/InvitationCompletion";
import RegisterShell from "@/components/auth/RegisterShell";
import RegisterForm from "@/components/auth/RegisterForm";
import VerifyEmailStep from "@/components/auth/VerifyEmailStep";
import { captureRegistrationInvite, registrationResumePath } from "@/components/auth/registrationInvite";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { isAuthenticated } = useAuth();
  const [invitation] = useState(captureRegistrationInvite);
  const returnTo = safeReturnTo();
  const resumePath = registrationResumePath(invitation, returnTo);
  const completing = new URLSearchParams(window.location.search).get("complete_registration") === "1";
  const [verified, setVerified] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [email, setEmail] = useState(invitation?.email || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Enter a valid email address, for example you@example.com.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match. Please retype them.");
      return;
    }
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (invitation?.email && normalizedEmail !== invitation.email) {
        throw new Error("Please register with the email address that received this invitation.");
      }
      await base44.auth.register({ email: normalizedEmail, password });
      setEmail(normalizedEmail);
      setShowOtp(true);
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await base44.auth.verifyOtp({ email, otpCode });
      if (result?.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (!result?.access_token) throw new Error("Email verification did not complete. Please try again.");
      base44.auth.setToken(result.access_token);
      // Activation has its own retry state, so a failed invitation lookup never
      // discards the verified session or asks for an already-used OTP again.
      setVerified(true);
    } catch (err) {
      setError(err.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      toast({ title: "Code sent", description: "Check your email for the new code." });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    }
  };

  const handleGoogle = async () => {
    setError("");
    setLoading(true);
    try {
      await signInWithProvider("google", new URL(invitation ? resumePath : returnTo, window.location.origin).href);
    } catch (err) {
      setError(err.message || "Could not sign in with Google");
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setShowOtp(false);
    setOtpCode("");
    setError("");
  };

  if (mfaChallenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={mfaChallenge} returnTo={resumePath} />
      </MfaScreen>
    );
  }
  if (verified || (isAuthenticated && (invitation || completing))) {
    return <InvitationCompletion invitation={invitation} returnTo={returnTo} resumePath={resumePath} />;
  }

  const loginPath = invitation
    ? `/login?returnTo=${encodeURIComponent(resumePath)}`
    : returnTo !== "/"
      ? `/login?returnTo=${encodeURIComponent(returnTo)}`
      : "/login";

  return (
    <RegisterShell
      step={showOtp ? 1 : 0}
      title={showOtp ? "Check your email" : "Create your caregiver account"}
      subtitle={
        showOtp
          ? "One quick step and your account is ready."
          : invitation
            ? "Finish setting up the account your invitation was sent to."
            : "New caregivers start here. It takes about two minutes."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link to={loginPath} className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {showOtp ? (
        <VerifyEmailStep
          email={email}
          code={otpCode}
          onCodeChange={setOtpCode}
          onVerify={handleVerify}
          onResend={handleResend}
          onBack={handleChangeEmail}
          error={error}
          loading={loading}
        />
      ) : (
        <RegisterForm
          email={email}
          onEmailChange={setEmail}
          password={password}
          onPasswordChange={setPassword}
          confirmPassword={confirmPassword}
          onConfirmChange={setConfirmPassword}
          onSubmit={handleSubmit}
          onGoogle={handleGoogle}
          error={error}
          loading={loading}
          invitation={invitation}
        />
      )}
    </RegisterShell>
  );
}