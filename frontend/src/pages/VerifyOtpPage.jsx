import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MailCheck } from "lucide-react";
import toast from "react-hot-toast";
import { authApi } from "../api/authApi";
import { getErrorMessage } from "../utils/errors";
import { OTP_RESEND_COOLDOWN_SEC } from "../utils/constants";
import OtpInput from "../components/common/OtpInput";
import Input from "../components/common/Input";
import Button from "../components/common/Button";

export default function VerifyOtpPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(OTP_RESEND_COOLDOWN_SEC);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error("Enter the 6-digit OTP code");
    setVerifying(true);
    try {
      const res = await authApi.verifyOtp({ email: email.trim().toLowerCase(), otp });
      toast.success(res.message || "Email verified! You can now log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid OTP"));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return toast.error("Enter your email first");
    setResending(true);
    try {
      const res = await authApi.resendOtp({ email: email.trim().toLowerCase() });
      toast.success(res.message || "New OTP sent!");
      setCooldown(OTP_RESEND_COOLDOWN_SEC);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not resend OTP"));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mb-3">
            <MailCheck className="h-6 w-6" />
          </span>
          <h1 className="text-2xl font-bold text-zinc-50">Verify your email</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Enter the 6-digit code sent to your inbox
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-5">
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-300">
              Verification Code
            </label>
            <OtpInput value={otp} onChange={setOtp} disabled={verifying} />
          </div>

          <Button type="submit" size="lg" loading={verifying} className="w-full">
            Verify Email
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <span className="text-zinc-500">Didn&apos;t receive the code?</span>
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="font-mono font-semibold text-orange-400 hover:text-orange-300 disabled:text-zinc-500 tabular-nums"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? "Sending..." : "Resend OTP"}
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500">
          <Link to="/login" className="text-zinc-300 hover:text-white">
            ← Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
