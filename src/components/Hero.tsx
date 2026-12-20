"use client";
import { BadgeCheck, Play, Pause, Upload } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

export default function Hero() {
  const { tracks, play, current, playing, setUploadOpen } = usePlayer();
  const featured = tracks[0];

  if (!featured) {
    return (
      <section className="relative mb-6 flex h-44 items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#0b1a1f] via-[#1b1233] to-[#3a1d63] px-8">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neon">Welcome to Vault.</p>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Your sound. Your space.</h1>
          <p className="mt-1.5 text-xs text-white/60">Drop your first track to feature it right here.</p>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="flex items-center gap-2 rounded-full bg-neon px-5 py-2.5 text-xs font-bold text-black hover:brightness-110"
        >
          <Upload size={14} /> Upload First Track
        </button>
      </section>
    );
  }

  const isPlaying = current?.id === featured.id && playing;

  return (
    <section className="relative mb-6 flex h-44 items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#0b1a1f] via-[#1b1233] to-[#3a1d63] px-4 sm:gap-6 sm:px-8">
      <div className="absolute -right-10 top-0 h-full w-80 bg-gradient-to-l from-neon/20 to-transparent blur-2xl" />
      <Cover hue={featured.hue} coverUrl={featured.coverUrl} className="h-20 w-20 shrink-0 sm:h-28 sm:w-28 rounded-xl shadow-2xl ring-1 ring-white/15" />
      <div className="relative min-w-0 flex-1">
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-white/70">
          <BadgeCheck size={14} className="text-neon" /> Featured on Vault.
        </p>
        <h1 className="truncate text-lg font-extrabold tracking-tight sm:text-2xl md:text-4xl">{featured.title}</h1>
        <p className="mt-1 text-xs text-white/60">
          {featured.artist} • {featured.plays} plays
        </p>
      </div>
      <button
        onClick={() => play(featured.id)}
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neon text-black shadow-[0_0_24px_rgba(56,189,248,0.6)] transition hover:scale-105"
      >
        {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
      </button>
    </section>
  );
}
