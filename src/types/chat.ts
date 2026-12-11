export type AppLanguage = "Tagalog" | "English" | "Bisaya";
export type ChatMode = "auto" | "code" | "essay" | "tutor";

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  data: string;
  size: number;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  provider?: string;
  imageUrl?: string;
  imagePrompt?: string;
  attachments?: ChatAttachment[];
}

export interface ChatSession {
  id: string;
  title: string;
  mode: ChatMode;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export type ActiveWorkspace =
  | "chat"
  | "image-studio"
  | "puretuber"
  | "voice-studio"
  | "tools-hub";

export interface WallpaperThemeConfig {
  wallpaperId: string;
  blur: number;
  dim: number;
}
