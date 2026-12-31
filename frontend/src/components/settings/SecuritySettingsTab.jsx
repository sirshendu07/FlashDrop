import { useState } from "react";
import { KeyRound, LogOut, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { authApi } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/errors";
import Input from "../common/Input";
import Button from "../common/Button";
import Modal from "../common/Modal";

export default function SecuritySettingsTab() {
  const { setTokens, logoutAll } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      return toast.error("New password must be at least 6 characters");
    }
    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match");
    }
    if (currentPassword === newPassword) {
      return toast.error("New password must be different from current password");
    }

    setChanging(true);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      if (res.accessToken || res.refreshToken) {
        setTokens({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
        });
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(
        res.message || "Password updated. Other devices have been signed out."
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not change password"));
    } finally {
      setChanging(false);
    }
  };

  const handleLogoutAll = async () => {
    setSigningOutAll(true);
    await logoutAll();
    setSigningOutAll(false);
    setConfirmOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="obsidian-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-white/8 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-zinc-50">Change Password</h2>
            <p className="text-xs text-zinc-400">
              Updates your password and signs out all other active devices automatically.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type="password"
            required
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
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
            label="Confirm New Password"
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

          <Button type="submit" loading={changing} disabled={changing}>
            Update Password
          </Button>
        </form>
      </div>

      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-rose-200">Active Sessions</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Revoke all refresh tokens across every browser and device, including this one.
              You will need to log in again.
            </p>
          </div>
        </div>

        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          <LogOut className="h-4 w-4" /> Sign out of all devices
        </Button>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !signingOutAll && setConfirmOpen(false)}
        title="Sign out of all devices?"
        subtitle="This immediately ends every active session on your account, including this browser."
        maxWidth="max-w-md"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="secondary"
            disabled={signingOutAll}
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button variant="danger" loading={signingOutAll} onClick={handleLogoutAll}>
            <LogOut className="h-4 w-4" /> Confirm Sign Out All
          </Button>
        </div>
      </Modal>
    </div>
  );
}
