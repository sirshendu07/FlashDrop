import { useState } from "react";
import { CheckCircle2, Mail, Shield, User } from "lucide-react";
import toast from "react-hot-toast";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/errors";
import Input from "../common/Input";
import Button from "../common/Button";
import Badge from "../common/Badge";

export default function ProfileSettingsTab() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);

  const isDirty = name.trim() !== (user?.name || "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      return toast.error("Name must be at least 2 characters");
    }
    setSaving(true);
    try {
      const res = await authApi.updateProfile({ name: trimmed });
      updateUser(res.user);
      setName(res.user.name);
      toast.success(res.message || "Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="obsidian-card rounded-2xl p-6 space-y-6">
      <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-5">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 border border-orange-500/30 text-lg font-bold text-orange-400">
            {user?.name?.[0]?.toUpperCase() || "U"}
          </span>
          <div>
            <h2 className="text-lg font-bold text-zinc-50">Profile Details</h2>
            <p className="text-xs text-zinc-400">Manage your display name and account info.</p>
          </div>
        </div>
        <Badge tone={user?.role === "ADMIN" ? "orange" : "neutral"}>
          <Shield className="h-3 w-3" /> {user?.role || "USER"}
        </Badge>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-400 tracking-wide">
          Email Address (Read-only)
        </label>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-zinc-950/60 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Mail className="h-4 w-4 text-zinc-500 shrink-0" />
            <span className="text-sm text-zinc-300 truncate">{user?.email}</span>
          </div>
          {user?.isVerified !== false && (
            <Badge tone="emerald" className="shrink-0">
              <CheckCircle2 className="h-3 w-3" /> Verified
            </Badge>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Display Name"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
        />

        <div className="flex justify-end pt-1">
          <Button type="submit" loading={saving} disabled={!isDirty || saving}>
            <User className="h-4 w-4" /> Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
