import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  Download,
  Menu,
  Mic,
  Paperclip,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MrvnLogo } from "./components/MrvnLogo";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import {
  ThemeWallpaperModal,
  WALLPAPERS,
} from "./components/ThemeWallpaperModal";
import { ToolWorkspacePanel } from "./components/ToolWorkspacePanel";
import type {
  ActiveWorkspace,
  AppLanguage,
  ChatAttachment,
  ChatMessage,
  ChatMode,
  ChatSession,
  WallpaperThemeConfig,
} from "./types/chat";
import { buildAuthHeaders } from "./utils/userApiKey";

const CHATS_STORAGE_KEY = "mrvn_ai_chats_v3";
const USER_NAME_KEY = "mrvn_ai_username_v2";
const LANGUAGE_KEY = "mrvn_ai_language_v2";
const THEME_KEY = "mrvn_ai_theme_v2";
const WALLPAPER_KEY = "mrvn_ai_wallpaper_v2";

function createNewSession(mode: ChatMode = "auto"): ChatSession {
  const now = Date.now();
  return {
    id: `chat-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: "New Chat",
    mode,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

const STARTER_PROMPTS: Array<{
  title: string;
  prompt: string;
  mode: ChatMode;
}> = [
  {
    title: "Build a clean app or script",
    prompt: "Gawa tayo ng malinis na React + TypeScript component para sa dashboard.",
    mode: "code",
  },
  {
    title: "Write a Taglish essay",
    prompt: "Sumulat ng maayos na reflection essay tungkol sa responsible use ng AI.",
    mode: "essay",
  },
  {
    title: "Explain a tricky topic",
    prompt: "Ipaliwanag nang simple kung paano gumagana ang async/await sa JavaScript.",
    mode: "tutor",
  },
  {
    title: "Generate an artwork",
    prompt: "Gumawa ng image: futuristic minimalist desk setup with warm sunset lighting",
    mode: "auto",
  },
];

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const [userName, setUserName] = useState<string>(() => {
    try {
      return localStorage.getItem(USER_NAME_KEY) || "Guest";
    } catch {
      return "Guest";
    }
  });
  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      return saved === "English" || saved === "Bisaya" ? saved : "Tagalog";
    } catch {
      return "Tagalog";
    }
  });
  const [wallpaperConfig, setWallpaperConfig] = useState<WallpaperThemeConfig>(
    () => {
      try {
        const raw = localStorage.getItem(WALLPAPER_KEY);
        if (raw) return JSON.parse(raw) as WallpaperThemeConfig;
      } catch {
        // Ignore
      }
      return { wallpaperId: "none", blur: 4, dim: 70 };
    }
  );

  const [chats, setChats] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem(CHATS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return [createNewSession()];
  });

  const [activeChatId, setActiveChatId] = useState<string>(() => chats[0].id);
  const [activeWorkspace, setActiveWorkspace] =
    useState<ActiveWorkspace>("chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [composerText, setComposerText] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [recordingMic, setRecordingMic] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "info" | "error";
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0],
    [chats, activeChatId]
  );

  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperConfig.wallpaperId) || null,
    [wallpaperConfig.wallpaperId]
  );

  const notify = (
    message: string,
    tone: "success" | "info" | "error" = "info"
  ) => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (theme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
      if (meta) meta.setAttribute("content", "#000000");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
      if (meta) meta.setAttribute("content", "#ffffff");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats.slice(0, 40)));
    } catch {
      // Ignore quota error
    }
  }, [chats]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_NAME_KEY, userName);
    } catch {}
  }, [userName]);

  useEffect(() => {
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {}
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(WALLPAPER_KEY, JSON.stringify(wallpaperConfig));
    } catch {}
  }, [wallpaperConfig]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages.length, isStreaming]);

  const updateChat = (
    chatId: string,
    updater: (chat: ChatSession) => ChatSession
  ) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? updater(c) : c)));
  };

  const handleNewChat = (mode: ChatMode = "auto") => {
    const created = createNewSession(mode);
    setChats((prev) => [created, ...prev]);
    setActiveChatId(created.id);
    setActiveWorkspace("chat");
  };

  const handleDeleteChat = (id: string) => {
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createNewSession();
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === id) {
        setActiveChatId(next[0].id);
      }
      return next;
    });
  };

  const handleClearAllChats = () => {
    const fresh = createNewSession();
    setChats([fresh]);
    setActiveChatId(fresh.id);
  };

  const handleAttachFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files)
      .slice(0, 4)
      .forEach((file) => {
        const reader = new FileReader();
        if (file.type.startsWith("image/")) {
          reader.onload = () => {
            const res = String(reader.result || "");
            const match = res.match(/^data:([^;]+);base64,(.+)$/);
            if (!match) return;
            setAttachments((prev) => [
              ...prev,
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                mimeType: match[1],
                data: match[2],
                size: file.size,
                previewUrl: res,
              },
            ]);
          };
          reader.readAsDataURL(file);
        } else {
          reader.onload = () => {
            const text = String(reader.result || "").slice(0, 24000);
            const encoded = btoa(unescape(encodeURIComponent(text)));
            setAttachments((prev) => [
              ...prev,
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                mimeType: file.type || "text/plain",
                data: encoded,
                size: file.size,
              },
            ]);
          };
          reader.readAsText(file);
        }
      });
  };

  const handleToggleVoiceInput = async () => {
    if (recordingMic) {
      recorderRef.current?.stop();
      setRecordingMic(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          const b64 = String(reader.result || "").split(",")[1] || "";
          if (!b64) return;
          try {
            const res = await fetch("/api/transcribe", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...buildAuthHeaders(),
              },
              body: JSON.stringify({
                audioBase64: b64,
                mimeType: blob.type || "audio/webm",
              }),
            });
            const d = await res.json();
            if (res.ok && d.text) {
              setComposerText((prev) =>
                prev ? `${prev.trim()} ${d.text}` : d.text
              );
            } else {
              notify(d.error || "Could not transcribe voice.", "error");
            }
          } catch {
            notify("Transcription failed.", "error");
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecordingMic(true);
    } catch {
      notify("Microphone permission denied.", "error");
    }
  };

  const generateInlineImage = async (
    chatId: string,
    assistantId: string,
    prompt: string,
    aspectRatio: "1:1" | "16:9" | "4:3" = "1:1"
  ) => {
    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ prompt, aspectRatio }),
      });
      const d = await res.json();
      const imageUrl = d.imageUrl || d.clientFetchUrl;
      if (res.ok && imageUrl) {
        updateChat(chatId, (chat) => ({
          ...chat,
          messages: chat.messages.map((m) =>
            m.id === assistantId
              ? { ...m, imageUrl, imagePrompt: prompt }
              : m
          ),
        }));
      }
    } catch {
      // Keep text response cleanly
    }
  };

  const sendMessage = async (overrideText?: string, overrideMode?: ChatMode) => {
    const rawText = (overrideText ?? composerText).trim();
    if ((!rawText && attachments.length === 0) || isStreaming) return;

    const currentChatId = activeChat.id;
    const modeToUse = overrideMode ?? activeChat.mode;
    const currentAttachments = [...attachments];

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: rawText || "Analyze attached file(s).",
      createdAt: Date.now(),
      attachments: currentAttachments,
    };

    const assistantId = `a-${Date.now() + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: Date.now() + 1,
    };

    const historyForApi = [...activeChat.messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
      attachments: m.attachments?.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        data: a.data,
      })),
    }));

    const isFirstPrompt = activeChat.messages.length === 0;

    updateChat(currentChatId, (chat) => ({
      ...chat,
      mode: modeToUse,
      updatedAt: Date.now(),
      messages: [...chat.messages, userMessage, assistantPlaceholder],
    }));

    if (!overrideText) setComposerText("");
    setAttachments([]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          mode: modeToUse,
          language,
          userName,
          clientTime: new Date().toLocaleString(),
        }),
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const block of events) {
          const lines = block.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const payload = JSON.parse(jsonStr) as {
                type?: string;
                text?: string;
                provider?: string;
                prompt?: string;
                aspectRatio?: "1:1" | "16:9" | "4:3";
              };
              if (payload.type === "chunk" && payload.text) {
                updateChat(currentChatId, (chat) => ({
                  ...chat,
                  updatedAt: Date.now(),
                  messages: chat.messages.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + payload.text }
                      : m
                  ),
                }));
              } else if (payload.type === "meta" && payload.provider) {
                updateChat(currentChatId, (chat) => ({
                  ...chat,
                  messages: chat.messages.map((m) =>
                    m.id === assistantId
                      ? { ...m, provider: payload.provider }
                      : m
                  ),
                }));
              } else if (payload.type === "image" && payload.prompt) {
                void generateInlineImage(
                  currentChatId,
                  assistantId,
                  payload.prompt,
                  payload.aspectRatio || "1:1"
                );
              }
            } catch {
              // Ignore partial frame
            }
          }
        }
      }

      if (isFirstPrompt && rawText) {
        fetch("/api/title", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...buildAuthHeaders(),
          },
          body: JSON.stringify({ prompt: rawText }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.title) {
              updateChat(currentChatId, (chat) => ({
                ...chat,
                title: d.title,
              }));
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const msg =
          err instanceof Error
            ? err.message
            : "Hindi makakonekta sa server ngayon.";
        updateChat(currentChatId, (chat) => ({
          ...chat,
          messages: chat.messages.map((m) =>
            m.id === assistantId && !m.content ? { ...m, content: msg } : m
          ),
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleReadAloud = async (text: string) => {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ text }),
      });
      const d = await res.json();
      if (res.ok && d.audioDataUrl) {
        const audio = new Audio(d.audioDataUrl);
        await audio.play();
        return;
      }
    } catch {
      // Fallback below
    }
    if ("speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "fil-PH";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-white dark:bg-[#09090B] text-[#111111] dark:text-[#F4F4F5]">
      {/* Optional Wallpaper Layer */}
      {activeWallpaper?.url && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src={activeWallpaper.url}
            alt=""
            className="w-full h-full object-cover"
            style={{ filter: `blur(${wallpaperConfig.blur}px)` }}
          />
          <div
            className="absolute inset-0 bg-white dark:bg-black"
            style={{ opacity: wallpaperConfig.dim / 100 }}
          />
        </div>
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chats={chats}
        activeChatId={activeChat.id}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={setActiveWorkspace}
        onSelectChat={setActiveChatId}
        onNewChat={() => handleNewChat("auto")}
        onDeleteChat={handleDeleteChat}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenWallpaper={() => setWallpaperOpen(true)}
        userName={userName}
      />

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="dw-navbar h-14 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="p-2 rounded-lg hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold truncate">
              {activeWorkspace === "chat"
                ? activeChat.title || "MRVN AI Pro"
                : activeWorkspace === "image-studio"
                  ? "Image Studio"
                  : activeWorkspace === "puretuber"
                    ? "PureTuber Player"
                    : activeWorkspace === "voice-studio"
                      ? "Voice Studio"
                      : "AI Tools Hub"}
            </h1>
          </div>

          {activeWorkspace === "chat" && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E4E4E7]/70 dark:bg-[#18181B]">
              {(["auto", "code", "essay", "tutor"] as ChatMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    updateChat(activeChat.id, (c) => ({ ...c, mode: m }))
                  }
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                    activeChat.mode === m
                      ? "bg-white dark:bg-[#27272A] text-[#111111] dark:text-white shadow-xs"
                      : "text-[#71717A]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto">
          {activeWorkspace !== "chat" ? (
            <ToolWorkspacePanel
              workspace={activeWorkspace}
              onLaunchPrompt={(prompt, mode) => {
                handleNewChat(mode);
                setComposerText(prompt);
              }}
              onNotify={notify}
            />
          ) : activeChat.messages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 py-10">
              <div className="w-full max-w-2xl text-center space-y-6">
                <div className="flex justify-center">
                  <MrvnLogo size="lg" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
                    Ano ang maitutulong ko ngayon, {userName}?
                  </h2>
                  <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA]">
                    Taglish, English, at Bisaya AI para sa coding, essays, photos, at voice — ready agad, walang login.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => void sendMessage(item.prompt, item.mode)}
                      className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/80 dark:bg-[#111114]/85 p-3.5 hover:border-[#71717A] transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#111111] dark:text-white">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1 line-clamp-2">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {activeChat.messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && <MrvnLogo size="sm" />}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-[#111111] text-white dark:bg-[#27272A]"
                          : "border border-[#E4E4E7] dark:border-[#27272A] bg-white/90 dark:bg-[#111114]/90"
                      }`}
                    >
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {msg.attachments.map((att) =>
                            att.previewUrl ? (
                              <img
                                key={att.id}
                                src={att.previewUrl}
                                alt={att.name}
                                onClick={() => setLightboxUrl(att.previewUrl!)}
                                className="w-24 h-24 rounded-lg object-cover cursor-pointer border border-white/15"
                              />
                            ) : (
                              <span
                                key={att.id}
                                className="text-xs underline opacity-80"
                              >
                                {att.name}
                              </span>
                            )
                          )}
                        </div>
                      )}

                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : msg.content ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none break-words">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <span className="text-xs text-[#71717A]">
                          Nag-iisip...
                        </span>
                      )}

                      {msg.imageUrl && (
                        <div className="mt-3 space-y-2">
                          <img
                            src={msg.imageUrl}
                            alt={msg.imagePrompt || "Generated artwork"}
                            onClick={() => setLightboxUrl(msg.imageUrl!)}
                            className="max-h-80 rounded-xl object-contain cursor-pointer bg-black/20"
                          />
                          <a
                            href={msg.imageUrl}
                            download={`mrvn-${msg.id}.png`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#71717A] hover:text-[#111111] dark:hover:text-white"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save image</span>
                          </a>
                        </div>
                      )}

                      {!isUser && msg.content && (
                        <div className="mt-2.5 pt-2 border-t border-[#E4E4E7]/60 dark:border-[#27272A]/80 flex items-center justify-between gap-3 text-[11px] text-[#71717A]">
                          <span>{msg.provider || "MRVN AI"}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(msg.content);
                                setCopiedId(msg.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="p-1 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                              aria-label="Copy response"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReadAloud(msg.content)}
                              className="p-1 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                              aria-label="Read aloud"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            {idx === activeChat.messages.length - 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const lastUser = [...activeChat.messages]
                                    .reverse()
                                    .find((m) => m.role === "user");
                                  if (lastUser) void sendMessage(lastUser.content);
                                }}
                                className="p-1 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                                aria-label="Regenerate"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={feedEndRef} />
            </div>
          )}
        </main>

        {/* Bottom Composer */}
        {activeWorkspace === "chat" && (
          <footer className="px-3 sm:px-6 pb-3 pt-2 shrink-0">
            <div className="max-w-3xl mx-auto rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/95 dark:bg-[#111114]/95 p-2.5 shadow-sm">
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 px-1.5 pb-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-1.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] px-2.5 py-1 text-xs"
                    >
                      <span className="truncate max-w-36">{att.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) =>
                            prev.filter((a) => a.id !== att.id)
                          )
                        }
                        className="text-[#71717A] hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.txt,.md,.json,.csv,.ts,.tsx,.js,.py,.kt,.html,.css"
                  className="hidden"
                  onChange={(e) => {
                    handleAttachFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files"
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-[#71717A] hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] shrink-0 cursor-pointer"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleVoiceInput()}
                  aria-label="Voice input"
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                    recordingMic
                      ? "bg-rose-600 text-white"
                      : "text-[#71717A] hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>

                <textarea
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  rows={1}
                  placeholder="Magtanong ng kahit ano sa MRVN AI..."
                  className="flex-1 max-h-36 resize-none bg-transparent py-2.5 px-1 text-sm text-[#111111] dark:text-white placeholder:text-[#71717A] focus:outline-none"
                />

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generating"
                    className="h-10 w-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Square className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!composerText.trim() && attachments.length === 0}
                    onClick={() => void sendMessage()}
                    aria-label="Send message"
                    className="dw-btn-primary h-10 w-10 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <img
            src={lightboxUrl}
            alt="Preview"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
          />
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-20 right-4 z-50 px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border ${
            toast.tone === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : toast.tone === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-[#111111] text-white dark:bg-[#27272A] border-[#27272A]"
          }`}
        >
          {toast.message}
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        userName={userName}
        onChangeUserName={setUserName}
        language={language}
        onChangeLanguage={setLanguage}
        onClearAllChats={handleClearAllChats}
        onNotify={notify}
      />

      <ThemeWallpaperModal
        isOpen={wallpaperOpen}
        onClose={() => setWallpaperOpen(false)}
        config={wallpaperConfig}
        onChangeConfig={setWallpaperConfig}
      />
    </div>
  );
}

export default App;
