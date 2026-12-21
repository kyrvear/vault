"use client";
import { usePlayer } from "./PlayerProvider";

export default function AmbientBackdrop() {
  const { current, playing } = usePlayer();
  if (!current) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[520px] overflow-hidden">
      {current.coverUrl ? (
        <img
          key={current.coverUrl}
          src={current.coverUrl}
          alt=""
          className={`h-full w-full scale-150 object-cover blur-3xl saturate-200 transition-opacity duration-1000 ${
            playing ? "opacity-[0.28]" : "opacity-[0.14]"
          }`}
        />
      ) : (
        <div
          className={`h-full w-full blur-3xl transition-opacity duration-1000 ${
            playing ? "opacity-35" : "opacity-15"
          }`}
          style={{
            backgroundImage: `radial-gradient(circle at 35% 15%, hsl(${current.hue} 85% 50%), transparent 70%)`,
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-bg/20 via-bg/65 to-bg" />
    </div>
  );
}
