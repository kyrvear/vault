"use client";
import { useState } from "react";
import { Heart, Download, Play, Pause, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

export default function TrendyGrid() {
  const { tracks, play, current, playing, likedIds, toggleLike, setSelectedArtist } = usePlayer();
  const [page, setPage] = useState(0);

  const maxPage = Math.max(0, Math.ceil(tracks.length / 4) - 1);
  const safePage = Math.min(page, maxPage);
  const visible = tracks.slice(safePage * 4, safePage * 4 + 4);

  if (tracks.length === 0) return null;

  return (
    <section className="mb-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold">Trendy Songs</h2>
        {maxPage > 0 && (
          <div className="flex gap-2 text-white/50">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={safePage === 0} className="hover:text-white disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage((p) => Math.min(maxPage, p + 1))} disabled={safePage === maxPage} className="hover:text-white disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {visible.map((t) => {
          const isOn = current?.id === t.id && playing;
          const isLiked = likedIds.has(t.id);
          return (
            <div key={t.id} className="group rounded-xl border border-white/5 bg-card p-2.5 transition hover:border-white/15">
              <div className="relative">
                <Cover hue={t.hue} coverUrl={t.coverUrl} className="aspect-[4/3] w-full rounded-lg" />
                <button
                  onClick={() => play(t.id)}
                  className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-neon text-black shadow-[0_0_18px_rgba(56,189,248,0.6)] transition ${
                    isOn ? "opacity-100" : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
                  }`}
                >
                  {isOn ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                <p className={`truncate text-[13px] font-semibold ${current?.id === t.id ? "text-neon" : ""}`}>{t.title}</p>
                {t.isPublic === false && <Lock size={11} className="shrink-0 text-amber-400" />}
              </div>
              <button
                onClick={() => setSelectedArtist(t.artist.split(",")[0].trim())}
                className="block truncate text-[11px] text-white/45 hover:text-white hover:underline"
              >
                {t.artist}
              </button>
              <div className="mt-2 flex items-center justify-between text-white/50">
                <div className="flex items-center gap-3">
                  <button onClick={() => toggleLike(t.id)} className={isLiked ? "text-neon" : "hover:text-white"} title={isLiked ? "Unlike" : "Like"}>
                    <Heart size={13} fill={isLiked ? "currentColor" : "none"} />
                  </button>
                  {t.allowDownload && (
                    <a href={t.src} download={`${t.title}.mp3`} target="_blank" rel="noreferrer" className="hover:text-neon" title="Download track">
                      <Download size={13} />
                    </a>
                  )}
                </div>
                <span className="text-[10px] tabular-nums text-white/35">{t.plays} plays</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
