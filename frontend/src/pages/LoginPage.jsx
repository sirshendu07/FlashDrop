import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Zap } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/errors";
import Input from "../components/common/Input";
import Button from "../components/common/Button";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(
    () => location.state?.email || searchParams.get("email") || ""
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      const target = location.state?.from || (user.role === "ADMIN" ? "/admin" : "/");
      navigate(target, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, "Login failed");
      toast.error(msg);
      if (err.response?.status === 403 && msg.toLowerCase().includes("verify")) {
        navigate(`/verify-otp?email=${encodeURIComponent(email.trim())}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-zinc-950 shadow-lg shadow-orange-500/25 mb-3">
            <Zap className="h-5 w-5 fill-current" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">Welcome back</h1>
          <p className="text-sm text-zinc-400 mt-1">Sign in to your FlashDrop account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-zinc-300 tracking-wide"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-orange-400 hover:text-orange-300"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="font-semibold text-orange-400 hover:text-orange-300">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
