import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import toast from "react-hot-toast";
import { authApi } from "../api/authApi";
import { getErrorMessage } from "../utils/errors";
import { OTP_RESEND_COOLDOWN_SEC } from "../utils/constants";
import Input from "../components/common/Input";
import OtpInput from "../components/common/OtpInput";
import Button from "../components/common/Button";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const sendResetOtp = async (e) => {
    e?.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return toast.error("Please enter your email address");
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: cleanEmail });
      toast.success(res.message || "Reset OTP sent if account exists.");
      setStep(2);
      setCooldown(OTP_RESEND_COOLDOWN_SEC);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not send reset OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error("Enter the 6-digit OTP");
    if (newPassword.length < 6) return toast.error("Password must be at least 6 characters");
    if (newPassword !== confirmPassword) return toast.error("Passwords do not match");

    const cleanEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      await authApi.resetPassword({
        email: cleanEmail,
        otp,
        newPassword,
      });
      toast.success("Password updated. Please log in.");
      navigate("/login", { replace: true, state: { email: cleanEmail } });
    } catch (err) {
      toast.error(getErrorMessage(err, "Password reset failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 mb-3">
            <KeyRound className="h-6 w-6" />
          </span>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`h-1.5 w-8 rounded-full transition-colors ${
                step >= 1 ? "bg-orange-500" : "bg-zinc-700"
              }`}
            />
            <span
              className={`h-1.5 w-8 rounded-full transition-colors ${
                step >= 2 ? "bg-orange-500" : "bg-zinc-700"
              }`}
            />
          </div>
          <h1 className="text-2xl font-bold text-zinc-50">
            {step === 1 ? "Forgot password?" : "Verify & reset password"}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {step === 1
              ? "We'll send a 6-digit OTP to your registered email"
              : `Enter the OTP sent to ${email.trim().toLowerCase()}`}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={sendResetOtp} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              placeholder="you@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Send Reset OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-300">
                6-digit OTP
              </label>
              <OtpInput value={otp} onChange={setOtp} disabled={loading} />
            </div>

            <Input
              label="New Password"
              type="password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm Password"
              type="password"
              required
              minLength={6}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={
                confirmPassword && newPassword !== confirmPassword
                  ? "Passwords do not match"
                  : undefined
              }
            />

            <Button type="submit" size="lg" loading={loading} className="w-full">
              Reset Password
            </Button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-zinc-400 hover:text-zinc-200"
              >
                Change email
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={sendResetOtp}
                className="font-mono font-semibold text-orange-400 hover:text-orange-300 disabled:text-zinc-500 tabular-nums"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-zinc-500">
          <Link to="/login" className="text-zinc-300 hover:text-white">
            ← Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
