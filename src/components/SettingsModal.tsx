import { useEffect, useState } from "react";
import {
  Check,
  Download,
  KeyRound,
  Lock,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { AppLanguage } from "../types/chat";
import {
  clearUserGeminiApiKey,
  clearUserGroqApiKey,
  hasUserGeminiApiKey,
  hasUserGroqApiKey,
  isValidGeminiKeyFormat,
  isValidGroqKeyFormat,
  setUserGeminiApiKey,
  setUserGroqApiKey,
} from "../utils/userApiKey";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  userName: string;
  onChangeUserName: (name: string) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onClearAllChats: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
}

const LANGUAGES: AppLanguage[] = ["Tagalog", "English", "Bisaya"];

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  userName,
  onChangeUserName,
  language,
  onChangeLanguage,
  onClearAllChats,
  onNotify,
}: SettingsModalProps) {
  const [draftName, setDraftName] = useState(userName);
  const [geminiInput, setGeminiInput] = useState("");
  const [groqInput, setGroqInput] = useState("");
  const [hasPersonalGemini, setHasPersonalGemini] = useState(() =>
    hasUserGeminiApiKey()
  );
  const [hasPersonalGroq, setHasPersonalGroq] = useState(() =>
    hasUserGroqApiKey()
  );
  const [serverStatus, setServerStatus] = useState<{
    source: string;
    groqSource: string;
  }>({ source: "env", groqSource: "none" });
  const [downloadingZip, setDownloadingZip] = useState(false);

  const [showPinUnlock, setShowPinUnlock] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [verifiedPin, setVerifiedPin] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [serverKeyInput, setServerKeyInput] = useState("");
  const [securityError, setSecurityError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftName(userName);
    setHasPersonalGemini(hasUserGeminiApiKey());
    setHasPersonalGroq(hasUserGroqApiKey());
    setSecurityError(null);
    fetch("/api/settings/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setServerStatus({
            source: d.source || "none",
            groqSource: d.groqSource || "none",
          });
        }
      })
      .catch(() => {});
  }, [isOpen, userName]);

  if (!isOpen) return null;

  const saveName = () => {
    const clean = draftName.trim() || "Guest";
    onChangeUserName(clean);
    onNotify("Profile name updated.", "success");
  };

  const handleSaveGroqKey = () => {
    if (!isValidGroqKeyFormat(groqInput)) {
      onNotify("Enter a valid Groq API key.", "error");
      return;
    }
    setUserGroqApiKey(groqInput);
    setGroqInput("");
    setHasPersonalGroq(true);
    onNotify("Personal Groq API key saved locally.", "success");
  };

  const handleSaveGeminiKey = () => {
    if (!isValidGeminiKeyFormat(geminiInput)) {
      onNotify("Enter a valid Gemini API key.", "error");
      return;
    }
    setUserGeminiApiKey(geminiInput);
    setGeminiInput("");
    setHasPersonalGemini(true);
    onNotify("Personal Gemini API key saved locally.", "success");
  };

  const handleDownloadFullZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    try {
      const res = await fetch("/MRVN_AI_FULL.zip", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "MRVN_AI_FULL.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify("MRVN_AI_FULL.zip downloaded.", "success");
    } catch {
      onNotify("Could not download MRVN_AI_FULL.zip.", "error");
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleVerifyPin = async () => {
    setSecurityError(null);
    try {
      const res = await fetch("/api/settings/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setSecurityError(d.error || "Invalid PIN.");
        return;
      }
      setVerifiedPin(pinInput);
      setAdminUnlocked(true);
      setPinInput("");
    } catch {
      setSecurityError("Failed to verify PIN.");
    }
  };

  const handleUpdateServerKey = async (reset = false) => {
    setSecurityError(null);
    try {
      const res = await fetch("/api/settings/api-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          reset
            ? { pin: verifiedPin, reset: true }
            : { pin: verifiedPin, apiKey: serverKeyInput }
        ),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSecurityError(d.error || "Failed to update key.");
        return;
      }
      setServerKeyInput("");
      setServerStatus((prev) => ({ ...prev, source: d.source || "none" }));
      onNotify(
        reset ? "Server key reverted to default." : "Server key updated.",
        "success"
      );
    } catch {
      setSecurityError("Network error updating server key.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
              Settings
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Guest mode active — all features work without signing in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#71717A] hover:text-[#111111] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Display Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" />
            <span>Guest Display Name</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={40}
              className="flex-1 h-9 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-transparent text-xs text-[#111111] dark:text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={saveName}
              className="dw-btn-primary px-3 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Language & Theme */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] block">
              Assistant Language
            </span>
            <div className="flex gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B]">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLanguage(lang)}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    language === lang
                      ? "bg-white dark:bg-[#27272A] text-[#111111] dark:text-white shadow-xs"
                      : "text-[#71717A]"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] block">
              Appearance
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full h-9 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium flex items-center justify-between text-[#111111] dark:text-[#F4F4F5] cursor-pointer"
            >
              <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
              {theme === "dark" ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Optional Personal Free API Keys */}
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#111111] dark:text-[#F4F4F5] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Optional Unlimited Keys (Stored Locally)</span>
            </span>
            <span className="text-[11px] text-[#71717A]">
              Server: {serverStatus.source}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex gap-2">
              <input
                type="password"
                value={groqInput}
                onChange={(e) => setGroqInput(e.target.value)}
                placeholder={
                  hasPersonalGroq
                    ? "Groq key active (enter new to replace)"
                    : "Optional Groq API key (gsk_...)"
                }
                className="flex-1 h-9 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-transparent text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveGroqKey}
                className="px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium cursor-pointer"
              >
                Save
              </button>
              {hasPersonalGroq && (
                <button
                  type="button"
                  onClick={() => {
                    clearUserGroqApiKey();
                    setHasPersonalGroq(false);
                    onNotify("Personal Groq key removed.", "info");
                  }}
                  className="px-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs text-rose-500 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="password"
                value={geminiInput}
                onChange={(e) => setGeminiInput(e.target.value)}
                placeholder={
                  hasPersonalGemini
                    ? "Gemini key active (enter new to replace)"
                    : "Optional Gemini API key (AIza...)"
                }
                className="flex-1 h-9 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-transparent text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveGeminiKey}
                className="px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium cursor-pointer"
              >
                Save
              </button>
              {hasPersonalGemini && (
                <button
                  type="button"
                  onClick={() => {
                    clearUserGeminiApiKey();
                    setHasPersonalGemini(false);
                    onNotify("Personal Gemini key removed.", "info");
                  }}
                  className="px-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs text-rose-500 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Full Source ZIP Export */}
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#111111] dark:text-[#F4F4F5]">
              Full Project ZIP (GitHub APK)
            </p>
            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
              Download complete workspace files + GitHub Actions APK workflow.
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingZip}
            onClick={() => void handleDownloadFullZip()}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] disabled:opacity-60 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingZip ? "Packing..." : "Download ZIP"}</span>
          </button>
        </div>

        {/* Admin PIN & Clear Chats */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClearAllChats();
              onNotify("All local chats cleared.", "info");
            }}
            className="inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat History</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPinUnlock((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-[#71717A] hover:text-[#111111] dark:hover:text-white cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Server Key Admin</span>
          </button>
        </div>

        {showPinUnlock && (
          <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] p-3 space-y-2">
            {!adminUnlocked ? (
              <div className="flex gap-2">
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter Admin PIN"
                  className="flex-1 h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-transparent text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleVerifyPin()}
                  className="dw-btn-primary px-3 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Unlock
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={serverKeyInput}
                    onChange={(e) => setServerKeyInput(e.target.value)}
                    placeholder="New server Gemini API key"
                    className="flex-1 h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-transparent text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleUpdateServerKey(false)}
                    className="dw-btn-primary px-3 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
                {serverStatus.source === "custom" && (
                  <button
                    type="button"
                    onClick={() => void handleUpdateServerKey(true)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#71717A] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Revert to default server key</span>
                  </button>
                )}
              </div>
            )}
            {securityError && (
              <p className="text-[11px] text-rose-500">{securityError}</p>
            )}
          </div>
        )}

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="dw-btn-primary px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
