"use client";
import { useEffect, useState } from "react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

export default function AmbientBackdrop() {
  const { current, playing, selectedReleaseId } = usePlayer();
  const [releaseVisual, setReleaseVisual] = useState<{ cover_url?: string | null; hue: number } | null>(null);

  useEffect(() => {
    if (!selectedReleaseId) {
      setReleaseVisual(null);
      return;
    }
    supabase.from("releases").select("cover_url, hue").eq("id", selectedReleaseId).maybeSingle().then(({ data }) => {
      if (data) setReleaseVisual(data);
    });
  }, [selectedReleaseId]);

  const coverUrl = releaseVisual ? releaseVisual.cover_url : current?.coverUrl;
  const hue = releaseVisual ? releaseVisual.hue : current?.hue ?? 280;
  const active = Boolean(releaseVisual) || playing;

  if (!releaseVisual && !current) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[560px] overflow-hidden">
      {coverUrl ? (
        <img
          key={coverUrl}
          src={coverUrl}
          alt=""
          className={`h-full w-full scale-150 object-cover blur-3xl saturate-200 transition-opacity duration-700 ${
            releaseVisual ? "opacity-60 sm:opacity-40" : active ? "opacity-[0.26]" : "opacity-[0.14]"
          }`}
        />
      ) : (
        <div
          className={`h-full w-full blur-3xl transition-opacity duration-700 ${
            releaseVisual ? "opacity-45" : active ? "opacity-35" : "opacity-15"
          }`}
          style={{
            backgroundImage: `radial-gradient(circle at 40% 15%, hsl(${hue} 85% 48%), transparent 72%)`,
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-bg/50 to-bg" />
    </div>
  );
}
