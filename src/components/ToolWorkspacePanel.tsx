import { useRef, useState } from "react";
import {
  BookOpen,
  Code2,
  Download,
  FileText,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mic,
  PenTool,
  Play,
  Search,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import type { ActiveWorkspace, ChatMode } from "../types/chat";
import { buildAuthHeaders } from "../utils/userApiKey";

interface ToolWorkspacePanelProps {
  workspace: Exclude<ActiveWorkspace, "chat">;
  onLaunchPrompt: (prompt: string, mode: ChatMode) => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
}

const IMAGE_STYLES = [
  "Photorealistic",
  "Digital Art",
  "Anime Studio",
  "Minimal 3D",
  "Cyberpunk",
  "Oil Painting",
];

const QUICK_TOOLS: Array<{
  id: string;
  title: string;
  subtitle: string;
  mode: ChatMode;
  prompt: string;
  icon: typeof Code2;
}> = [
  {
    id: "code-architect",
    title: "Code & Debug Helper",
    subtitle: "Build, refactor, or debug TypeScript, React, Kotlin, or Python.",
    mode: "code",
    prompt: "Tulungan mo akong gumawa o mag-debug ng code para sa: ",
    icon: Code2,
  },
  {
    id: "essay-writer",
    title: "Essay & Report Writer",
    subtitle: "Structured essays, reflection papers, and school assignments.",
    mode: "essay",
    prompt: "Sumulat ng malinaw at maayos na essay tungkol sa: ",
    icon: PenTool,
  },
  {
    id: "translator",
    title: "Tagalog · English · Bisaya",
    subtitle: "Natural, context-aware translation across local and global languages.",
    mode: "auto",
    prompt: "I-translate ito nang natural (Tagalog / English / Bisaya): ",
    icon: Languages,
  },
  {
    id: "math-tutor",
    title: "Math & Science Tutor",
    subtitle: "Step-by-step explanations and formula breakdowns.",
    mode: "tutor",
    prompt: "Ipaliwanag nang step-by-step kung paano i-solve ito: ",
    icon: BookOpen,
  },
  {
    id: "resume-maker",
    title: "Resume & Cover Letter",
    subtitle: "Clean ATS-ready CV sections and application letters.",
    mode: "essay",
    prompt: "Tulungan mo akong gumawa ng professional resume para sa role na: ",
    icon: FileText,
  },
  {
    id: "summarizer",
    title: "Smart Notes Summarizer",
    subtitle: "Turn long lectures, PDFs, or articles into key takeaways.",
    mode: "tutor",
    prompt: "Ibuod ito sa pinakamalinaw na bullet points: ",
    icon: Sparkles,
  },
];

export function ToolWorkspacePanel({
  workspace,
  onLaunchPrompt,
  onNotify,
}: ToolWorkspacePanelProps) {
  // Image Studio state
  const [imgPrompt, setImgPrompt] = useState("");
  const [imgStyle, setImgStyle] = useState("Photorealistic");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "4:3">("1:1");
  const [sourceImage, setSourceImage] = useState<{
    data: string;
    mimeType: string;
    preview: string;
  } | null>(null);
  const [generatingImg, setGeneratingImg] = useState(false);
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState<string | null>(null);

  // PureTuber state
  const [ytQuery, setYtQuery] = useState("");
  const [ytSearching, setYtSearching] = useState(false);
  const [ytResults, setYtResults] = useState<
    Array<{
      videoId: string;
      title: string;
      channelTitle: string;
      thumbnail: string;
    }>
  >([]);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loadingStream, setLoadingStream] = useState(false);

  // Voice Studio state
  const [ttsText, setTtsText] = useState("");
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleUploadSourceImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const match = result.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) return;
      setSourceImage({ mimeType: match[1], data: match[2], preview: result });
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateImage = async () => {
    const cleanPrompt = imgPrompt.trim();
    if (!cleanPrompt || generatingImg) return;
    setGeneratingImg(true);
    setGeneratedCaption(null);
    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({
          prompt: cleanPrompt,
          style: imgStyle,
          aspectRatio,
          sourceImage: sourceImage
            ? { data: sourceImage.data, mimeType: sourceImage.mimeType }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate image.");
      }
      const nextUrl = data.imageUrl || data.clientFetchUrl;
      if (!nextUrl) throw new Error("No image URL returned.");
      setGeneratedImgUrl(nextUrl);
      setGeneratedCaption(data.caption || data.providerLabel || null);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Image generation failed.",
        "error"
      );
    } finally {
      setGeneratingImg(false);
    }
  };

  const extractYoutubeId = (input: string): string | null => {
    const trimmed = input.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(
      /(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : null;
  };

  const loadVideo = async (videoId: string) => {
    setActiveVideoId(videoId);
    setStreamUrl(null);
    setLoadingStream(true);
    try {
      const res = await fetch(
        `/api/youtube/streams?videoId=${encodeURIComponent(videoId)}`
      );
      if (res.ok) {
        const data = await res.json();
        const url = data.muxed720Url || data.muxed360Url || data.hlsUrl || null;
        if (url) setStreamUrl(url);
      }
    } catch {
      // Fallback to embed automatically
    } finally {
      setLoadingStream(false);
    }
  };

  const handleYtSearch = async () => {
    const q = ytQuery.trim();
    if (!q || ytSearching) return;
    const directId = extractYoutubeId(q);
    if (directId) {
      void loadVideo(directId);
      return;
    }
    setYtSearching(true);
    try {
      const res = await fetch(
        `/api/youtube/search?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (!res.ok) {
        onNotify(
          data.error || "YouTube search unavailable. Paste a YouTube link/ID directly.",
          "info"
        );
        return;
      }
      const items = Array.isArray(data.items)
        ? data.items
        : Array.isArray(data.results)
          ? data.results
          : [];
      setYtResults(
        items.map((item: Record<string, unknown>) => ({
          videoId: String(item.videoId || item.id || ""),
          title: String(item.title || "Video"),
          channelTitle: String(item.channelTitle || item.author || ""),
          thumbnail: String(item.thumbnail || ""),
        }))
      );
      if (items.length === 0) {
        onNotify("No videos found. Try another keyword or paste a YouTube URL.", "info");
      }
    } catch {
      onNotify("Search failed. Paste a YouTube URL or video ID directly.", "error");
    } finally {
      setYtSearching(false);
    }
  };

  const handleSynthesizeTts = async () => {
    const clean = ttsText.trim();
    if (!clean || ttsLoading) return;
    setTtsLoading(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ text: clean }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioDataUrl) {
        throw new Error(data.error || "TTS failed.");
      }
      setTtsAudioUrl(data.audioDataUrl);
    } catch (err) {
      if ("speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = "fil-PH";
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
        onNotify("Playing browser speech fallback.", "info");
      } else {
        onNotify(err instanceof Error ? err.message : "TTS failed.", "error");
      }
    } finally {
      setTtsLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          const b64 = String(reader.result || "").split(",")[1] || "";
          if (!b64) return;
          setTranscribing(true);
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
            const data = await res.json();
            if (res.ok && data.text) {
              setTranscript(data.text);
            } else {
              onNotify(data.error || "Transcription failed.", "error");
            }
          } catch {
            onNotify("Failed to transcribe audio.", "error");
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      onNotify("Microphone permission required.", "error");
    }
  };

  if (workspace === "image-studio") {
    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-[#111111] dark:text-white">
            Image Studio
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Generate crisp artwork or upload a reference photo to transform.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/85 dark:bg-[#111114]/90 p-4 space-y-4">
          <textarea
            value={imgPrompt}
            onChange={(e) => setImgPrompt(e.target.value)}
            rows={3}
            placeholder="Describe the image you want to create or edit (e.g., Futuristic Manila skyline at sunset, cinematic lighting)..."
            className="w-full rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-transparent p-3 text-sm text-[#111111] dark:text-white focus:outline-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={imgStyle}
              onChange={(e) => setImgStyle(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-xs"
            >
              {IMAGE_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <div className="flex gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B]">
              {(["1:1", "16:9", "4:3"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAspectRatio(r)}
                  className={`flex-1 rounded-lg text-xs font-medium cursor-pointer ${
                    aspectRatio === r
                      ? "bg-white dark:bg-[#27272A] text-[#111111] dark:text-white shadow-xs"
                      : "text-[#71717A]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <label className="h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]">
              <Upload className="w-3.5 h-3.5" />
              <span>{sourceImage ? "Change Photo" : "Edit Photo"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadSourceImage(e.target.files?.[0])}
              />
            </label>
          </div>

          {sourceImage && (
            <div className="flex items-center gap-3">
              <img
                src={sourceImage.preview}
                alt="Reference"
                className="w-14 h-14 rounded-lg object-cover border border-[#E4E4E7] dark:border-[#27272A]"
              />
              <button
                type="button"
                onClick={() => setSourceImage(null)}
                className="text-xs text-rose-500 hover:underline cursor-pointer"
              >
                Remove reference photo
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={!imgPrompt.trim() || generatingImg}
            onClick={() => void handleGenerateImage()}
            className="dw-btn-primary h-10 px-5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {generatingImg ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImageIcon className="w-4 h-4" />
            )}
            <span>{generatingImg ? "Generating..." : "Generate Image"}</span>
          </button>
        </div>

        {generatedImgUrl && (
          <div className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/85 dark:bg-[#111114]/90 p-4 space-y-3">
            <img
              src={generatedImgUrl}
              alt={imgPrompt}
              className="w-full max-h-[480px] object-contain rounded-xl bg-black/20"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#71717A]">
                {generatedCaption || "Generated image ready"}
              </span>
              <a
                href={generatedImgUrl}
                download={`mrvn-image-${Date.now()}.png`}
                target="_blank"
                rel="noreferrer"
                className="dw-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (workspace === "puretuber") {
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-[#111111] dark:text-white">
            PureTuber Player
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Search YouTube or paste any YouTube video URL / ID to play cleanly.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={ytQuery}
            onChange={(e) => setYtQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleYtSearch();
            }}
            placeholder="Search videos or paste YouTube URL / Video ID..."
            className="flex-1 h-10 px-3.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/80 dark:bg-[#111114]/90 text-sm focus:outline-none"
          />
          <button
            type="button"
            disabled={ytSearching || !ytQuery.trim()}
            onClick={() => void handleYtSearch()}
            className="dw-btn-primary h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {ytSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>Search</span>
          </button>
        </div>

        {activeVideoId && (
          <div className="rounded-2xl overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] bg-black aspect-video relative">
            {loadingStream ? (
              <div className="w-full h-full flex items-center justify-center text-white text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading clean stream...</span>
              </div>
            ) : streamUrl ? (
              <video
                src={streamUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full"
              />
            ) : (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?autoplay=1`}
                title="PureTuber Player"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            )}
          </div>
        )}

        {ytResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ytResults.map((item) => (
              <button
                key={item.videoId}
                type="button"
                onClick={() => void loadVideo(item.videoId)}
                className="flex gap-3 p-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/80 dark:bg-[#111114]/90 text-left hover:border-[#71717A] transition-colors cursor-pointer"
              >
                {item.thumbnail && (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="w-28 h-16 rounded-lg object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#111111] dark:text-white line-clamp-2">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#71717A] mt-1 truncate">
                    {item.channelTitle}
                  </p>
                </div>
                <Play className="w-4 h-4 shrink-0 self-center text-[#71717A]" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (workspace === "voice-studio") {
    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-xl font-semibold text-[#111111] dark:text-white">
            Voice Studio
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Speak to transcribe Tagalog/English audio, or convert text into natural voice.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/85 dark:bg-[#111114]/90 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
              Speech to Text Transcriber
            </h3>
            <button
              type="button"
              onClick={() => void toggleRecording()}
              className={`h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                recording
                  ? "bg-rose-600 text-white"
                  : "dw-btn-primary"
              }`}
            >
              {recording ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop Recording</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>Record Voice</span>
                </>
              )}
            </button>
          </div>

          {transcribing && (
            <p className="text-xs text-[#71717A] flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Transcribing audio...</span>
            </p>
          )}

          {transcript && (
            <div className="space-y-2">
              <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] p-3 text-xs text-[#111111] dark:text-white">
                {transcript}
              </div>
              <button
                type="button"
                onClick={() => onLaunchPrompt(transcript, "auto")}
                className="dw-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                Send to AI Chat
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/85 dark:bg-[#111114]/90 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
            Natural Taglish Voice Generator
          </h3>
          <textarea
            value={ttsText}
            onChange={(e) => setTtsText(e.target.value)}
            rows={3}
            placeholder="Mag-type ng Tagalog o English text na ipapabasa..."
            className="w-full rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-transparent p-3 text-sm focus:outline-none"
          />
          <button
            type="button"
            disabled={!ttsText.trim() || ttsLoading}
            onClick={() => void handleSynthesizeTts()}
            className="dw-btn-primary h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {ttsLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>Generate Voice</span>
          </button>

          {ttsAudioUrl && (
            <audio src={ttsAudioUrl} controls className="w-full mt-2" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[#111111] dark:text-white">
          AI Tools Hub
        </h2>
        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
          Launch focused workflows directly in MRVN AI Pro.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {QUICK_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onLaunchPrompt(tool.prompt, tool.mode)}
              className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white/85 dark:bg-[#111114]/90 p-4 text-left hover:border-[#71717A] transition-colors space-y-2 cursor-pointer"
            >
              <Icon className="w-5 h-5 text-[#111111] dark:text-white" />
              <p className="text-sm font-semibold text-[#111111] dark:text-white">
                {tool.title}
              </p>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                {tool.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
