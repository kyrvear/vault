"use client";
import { Play, Pause, Heart, Upload } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

export default function Hero() {
  const { tracks, play, current, playing, likedIds, toggleLike, setUploadOpen, setSelectedArtist } = usePlayer();
  const featured = tracks[0];

  if (!featured) {
    return (
      <section className="mb-8 rounded-2xl border border-white/[0.08] bg-card p-8">
        <p className="text-[11px] font-medium uppercase tracking-widest text-white/40">Welcome to Vault.</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Your sound, unfiltered.</h1>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/50">
          Upload lossless WAV or MP3 tracks, build EPs and albums, and share directly with listeners.
        </p>
        <button
          onClick={() => setUploadOpen(true)}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-white/90"
        >
          <Upload size={14} /> Upload First Track
        </button>
      </section>
    );
  }

  const isFeaturedPlaying = current?.id === featured.id && playing;
  const isLiked = likedIds.has(featured.id);

  return (
    <section className="relative mb-8 flex items-center gap-5 overflow-hidden rounded-2xl border border-white/[0.08] bg-card p-5 sm:gap-7 sm:p-7">
      {featured.coverUrl && (
        <img
          src={featured.coverUrl}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-20 blur-3xl saturate-150"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg/90 via-bg/70 to-transparent" />

      <Cover
        hue={featured.hue}
        coverUrl={featured.coverUrl}
        className="relative z-10 h-24 w-24 shrink-0 rounded-xl shadow-2xl ring-1 ring-white/10 sm:h-32 sm:w-32"
      />

      <div className="relative z-10 min-w-0 flex-1">
        <span className="inline-block rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">
          Featured Release
        </span>
        <h1 className="mt-2 truncate text-xl font-semibold tracking-tight sm:text-3xl">{featured.title}</h1>
        <p className="mt-1 truncate text-xs text-white/55">
          By{" "}
          <button
            onClick={() => setSelectedArtist(featured.artist.split(",")[0].trim())}
            className="font-medium text-white/85 hover:text-white hover:underline"
          >
            {featured.artist}
          </button>{" "}
          • {featured.genre || "Single"} • {featured.plays} plays
        </p>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => play(featured.id)}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition hover:scale-[1.02] hover:bg-white/90"
          >
            {isFeaturedPlaying ? <><Pause size={14} fill="currentColor" /> Pause</> : <><Play size={14} fill="currentColor" /> Play</>}
          </button>
          <button
            onClick={() => toggleLike(featured.id)}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isLiked
                ? "border-neon/40 bg-neon/10 text-neon"
                : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
            }`}
          >
            <Heart size={15} fill={isLiked ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </section>
  );
}
