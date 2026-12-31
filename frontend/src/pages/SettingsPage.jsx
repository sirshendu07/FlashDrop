import { useState } from "react";
import { Settings, User, ShieldCheck } from "lucide-react";
import ProfileSettingsTab from "../components/settings/ProfileSettingsTab";
import SecuritySettingsTab from "../components/settings/SecuritySettingsTab";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: ShieldCheck },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
          <Settings className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
            Account Settings
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Update your profile, password, and active device sessions.
          </p>
        </div>
      </div>

      {/* Mobile pill tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar lg:hidden">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
              activeTab === id
                ? "bg-orange-500 border-orange-500 text-zinc-950"
                : "bg-zinc-900/80 border-white/10 text-zinc-300"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Desktop sidebar tabs */}
        <aside className="hidden lg:block lg:col-span-3 obsidian-card rounded-2xl p-2 space-y-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === id
                  ? "bg-orange-500/15 text-orange-400 border border-orange-500/30"
                  : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </aside>

        <div className="lg:col-span-9">
          {activeTab === "profile" ? <ProfileSettingsTab /> : <SecuritySettingsTab />}
        </div>
      </div>
    </div>
  );
}
