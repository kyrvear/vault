"use client";
import { useEffect, useState } from "react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

function extractDominantRgb(imgUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let rSum = 0, gSum = 0, bSum = 0, weightSum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 128) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          // Favor vibrant pixels over pure black/gray shadows
          const brightness = max / 255;
          if (brightness < 0.12) continue;
          const weight = 0.3 + sat * 2.5 + brightness * 0.5;
          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          weightSum += weight;
        }
        if (weightSum === 0) return resolve(null);
        resolve(`${Math.round(rSum / weightSum)}, ${Math.round(gSum / weightSum)}, ${Math.round(bSum / weightSum)}`);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imgUrl;
  });
}

export default function AmbientBackdrop() {
  const { current, playing, selectedReleaseId, selectedArtist } = usePlayer();
  const [releaseVisual, setReleaseVisual] = useState<{ cover_url?: string | null; hue: number } | null>(null);
  const [artistRgb, setArtistRgb] = useState<string | null>(null);
  const [artistBanner, setArtistBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedReleaseId) { setReleaseVisual(null); return; }
    supabase.from("releases").select("cover_url, hue").eq("id", selectedReleaseId).maybeSingle().then(({ data }) => {
      if (data) setReleaseVisual(data);
    });
  }, [selectedReleaseId]);

  useEffect(() => {
    if (!selectedArtist) { setArtistRgb(null); setArtistBanner(null); return; }
    let active = true;
    supabase.from("profiles").select("*").ilike("username", selectedArtist.trim()).maybeSingle().then(async ({ data }) => {
      if (!active || !data) return;
      setArtistBanner(data.banner_url || null);
      const sourceImg = data.banner_url || data.avatar_url;
      if (sourceImg) {
        const rgb = await extractDominantRgb(sourceImg);
        if (active) setArtistRgb(rgb || "37, 99, 235");
      } else {
        setArtistRgb("37, 99, 235");
      }
    });
    return () => { active = false; };
  }, [selectedArtist]);

  // Full-screen dominant color wash on Artist Profile
  if (selectedArtist && artistRgb) {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 22%, rgba(${artistRgb}, 0.58) 0%, rgba(${artistRgb}, 0.25) 48%, rgba(9, 9, 11, 0.96) 95%)`,
        }}
      >
        {artistBanner && (
          <img
            src={artistBanner}
            alt=""
            className="h-[460px] w-full scale-110 object-cover opacity-65 blur-xl"
            style={{
              maskImage: "radial-gradient(ellipse 52% 46% at 50% 36%, black 10%, transparent 72%)",
              WebkitMaskImage: "radial-gradient(ellipse 52% 46% at 50% 36%, black 10%, transparent 72%)",
            }}
          />
        )}
      </div>
    );
  }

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
