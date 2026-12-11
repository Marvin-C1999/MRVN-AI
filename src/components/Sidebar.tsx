import {
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
  Moon,
  Palette,
  PlayCircle,
  Plus,
  Settings,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { ActiveWorkspace, ChatSession } from "../types/chat";
import { MrvnLogo } from "./MrvnLogo";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  chats: ChatSession[];
  activeChatId: string;
  activeWorkspace: ActiveWorkspace;
  onSelectWorkspace: (ws: ActiveWorkspace) => void;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenWallpaper: () => void;
  userName: string;
}

const WORKSPACE_ITEMS: Array<{
  id: ActiveWorkspace;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: "chat", label: "AI Chat", icon: MessageSquare },
  { id: "image-studio", label: "Image Studio", icon: ImageIcon },
  { id: "puretuber", label: "PureTuber", icon: PlayCircle },
  { id: "voice-studio", label: "Voice Studio", icon: Mic },
  { id: "tools-hub", label: "AI Tools", icon: Layers },
];

export function Sidebar({
  isOpen,
  onClose,
  chats,
  activeChatId,
  activeWorkspace,
  onSelectWorkspace,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  theme,
  onToggleTheme,
  onOpenSettings,
  onOpenWallpaper,
  userName,
}: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 flex flex-col border-r border-[#E4E4E7] dark:border-[#27272A] bg-[#F8F8FA] dark:bg-[#0D0D10] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#E4E4E7] dark:border-[#27272A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <MrvnLogo size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-[#111111] dark:text-[#F4F4F5] truncate">
                MRVN AI Pro
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                Guest · {userName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-2 rounded-lg text-[#71717A] hover:text-[#111111] dark:hover:text-white lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full dw-btn-primary h-10 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <nav className="grid grid-cols-1 gap-1 pt-1" aria-label="Workspaces">
            {WORKSPACE_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeWorkspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectWorkspace(item.id);
                    onClose();
                  }}
                  className={`h-9 px-3 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#E4E4E7] dark:bg-[#27272A] text-[#111111] dark:text-white"
                      : "text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#EFEFF2] dark:hover:bg-[#18181B]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <p className="px-2 pb-1 text-[11px] font-medium text-[#71717A] dark:text-[#71717A]">
            Recent Conversations
          </p>
          {chats.map((chat) => {
            const active = activeWorkspace === "chat" && chat.id === activeChatId;
            return (
              <div
                key={chat.id}
                className={`group flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                  active
                    ? "bg-[#E4E4E7] dark:bg-[#27272A] text-[#111111] dark:text-white font-medium"
                    : "text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#EFEFF2] dark:hover:bg-[#18181B]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkspace("chat");
                    onSelectChat(chat.id);
                    onClose();
                  }}
                  className="flex-1 text-left truncate cursor-pointer"
                >
                  {chat.title || "New Chat"}
                </button>
                {chats.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteChat(chat.id)}
                    aria-label="Delete chat"
                    className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1 rounded hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#E4E4E7] dark:border-[#27272A] grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onOpenWallpaper}
            className="h-9 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#EFEFF2] dark:hover:bg-[#18181B] cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Theme</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-9 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#EFEFF2] dark:hover:bg-[#18181B] cursor-pointer"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="h-9 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-[#EFEFF2] dark:hover:bg-[#18181B] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
}
