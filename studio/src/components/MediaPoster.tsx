import { useState } from "react";
import { Film } from "lucide-react";

interface MediaPosterProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export function MediaPoster({
  src,
  alt,
  className = "",
  aspectClass = "aspect-[2/3]",
}: MediaPosterProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#14171C] text-[#7A8291] overflow-hidden ${aspectClass} ${className}`}
        aria-label={alt}
      >
        <Film className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="px-3 text-center text-[11px] leading-snug text-[#9AA2B1] line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative bg-[#14171C] overflow-hidden ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
