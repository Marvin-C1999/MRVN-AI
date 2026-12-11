import { Check, X } from "lucide-react";
import type { WallpaperThemeConfig } from "../types/chat";
import wallpaperAbstract from "../assets/images/wallpaper_abstract.jpg";
import wallpaperCityNight from "../assets/images/wallpaper_city_night.jpg";
import wallpaperMinimal from "../assets/images/wallpaper_minimal.jpg";
import wallpaperNature from "../assets/images/wallpaper_nature.jpg";
import wallpaperOcean from "../assets/images/wallpaper_ocean.jpg";
import wallpaperSpace from "../assets/images/wallpaper_space.jpg";

export const WALLPAPERS: Array<{ id: string; label: string; url: string | null }> = [
  { id: "none", label: "Clean Solid", url: null },
  { id: "space", label: "Deep Space", url: wallpaperSpace },
  { id: "city", label: "City Night", url: wallpaperCityNight },
  { id: "ocean", label: "Midnight Ocean", url: wallpaperOcean },
  { id: "nature", label: "Forest Mist", url: wallpaperNature },
  { id: "abstract", label: "Obsidian Flow", url: wallpaperAbstract },
  { id: "minimal", label: "Studio Minimal", url: wallpaperMinimal },
];

interface ThemeWallpaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: WallpaperThemeConfig;
  onChangeConfig: (next: WallpaperThemeConfig) => void;
}

export function ThemeWallpaperModal({
  isOpen,
  onClose,
  config,
  onChangeConfig,
}: ThemeWallpaperModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
              Workspace Wallpaper
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Customize your chat canvas backdrop and legibility dim.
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

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {WALLPAPERS.map((wp) => {
            const selected = config.wallpaperId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => onChangeConfig({ ...config, wallpaperId: wp.id })}
                className={`relative h-24 rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                  selected
                    ? "border-[#111111] dark:border-white ring-2 ring-[#111111]/20 dark:ring-white/25"
                    : "border-[#E4E4E7] dark:border-[#27272A]"
                }`}
              >
                {wp.url ? (
                  <img
                    src={wp.url}
                    alt={wp.label}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-900 dark:to-black" />
                )}
                <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-black/60 text-white text-[11px] font-medium flex items-center justify-between">
                  <span className="truncate">{wp.label}</span>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>

        {config.wallpaperId !== "none" && (
          <div className="space-y-3 pt-1">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#52525B] dark:text-[#A1A1AA]">
                <span>Backdrop Dim</span>
                <span className="font-mono">{config.dim}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={90}
                value={config.dim}
                onChange={(e) =>
                  onChangeConfig({ ...config, dim: Number(e.target.value) })
                }
                className="w-full accent-[#111111] dark:accent-white"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#52525B] dark:text-[#A1A1AA]">
                <span>Blur</span>
                <span className="font-mono">{config.blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={config.blur}
                onChange={(e) =>
                  onChangeConfig({ ...config, blur: Number(e.target.value) })
                }
                className="w-full accent-[#111111] dark:accent-white"
              />
            </label>
          </div>
        )}

        <div className="pt-2 flex justify-end">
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
