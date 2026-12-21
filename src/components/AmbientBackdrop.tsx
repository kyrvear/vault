"use client";
import { usePlayer } from "./PlayerProvider";

export default function AmbientBackdrop() {
  const { current, playing } = usePlayer();
  if (!current) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[440px] overflow-hidden">
      {current.coverUrl ? (
        <img
          key={current.coverUrl}
          src={current.coverUrl}
          alt=""
          className={`h-full w-full scale-125 object-cover blur-3xl saturate-150 transition-opacity duration-1000 ${
            playing ? "opacity-[0.16]" : "opacity-[0.08]"
          }`}
        />
      ) : (
        <div
          className={`h-full w-full blur-3xl transition-opacity duration-1000 ${
            playing ? "opacity-25" : "opacity-10"
          }`}
          style={{
            backgroundImage: `radial-gradient(circle at 35% 15%, hsl(${current.hue} 80% 45%), transparent 70%)`,
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-bg/75 to-bg" />
    </div>
  );
}
