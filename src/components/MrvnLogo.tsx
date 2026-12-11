interface MrvnLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "w-8 h-8 rounded-lg",
  md: "w-10 h-10 rounded-xl",
  lg: "w-16 h-16 rounded-2xl",
};

export function MrvnLogo({ size = "md", className = "" }: MrvnLogoProps) {
  return (
    <div
      className={`relative overflow-hidden bg-black shrink-0 border border-white/10 ${SIZE_CLASSES[size]} ${className}`}
    >
      <video
        src="/assets/aistudio/mrvn-icon-shine-loop_36db763e.mp4"
        poster="/icon-192.png"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-cover pointer-events-none select-none"
      />
    </div>
  );
}
