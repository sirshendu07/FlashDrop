import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Zap } from "lucide-react";
import toast from "react-hot-toast";
import { authApi } from "../api/authApi";
import { getErrorMessage } from "../utils/errors";
import Input from "../components/common/Input";
import Button from "../components/common/Button";

export default function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await authApi.signup({ name: name.trim(), email: cleanEmail, password });
      toast.success(res.message || "OTP sent to your email!");
      navigate(`/verify-otp?email=${encodeURIComponent(cleanEmail)}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Signup failed"));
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
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">Create account</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Join FlashDrop for instant drops and exclusive deals
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            required
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            required
            minLength={6}
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Sign Up &amp; Send OTP
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-orange-400 hover:text-orange-300">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
