"use client";
import { useState, useRef, useEffect } from "react";
import { Shuffle, SkipBack, SkipForward, Repeat, Play, Pause, Volume2, Heart, MoreHorizontal, ListPlus, Mic2, Disc3, Check } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function PlayerBar() {
  const p = usePlayer();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowPlaylists(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!p.current) return null;
  const pct = p.duration ? (p.time / p.duration) * 100 : 0;

  const handleAdd = async (playlistId: string) => {
    const ok = await p.addToPlaylist(playlistId, p.current.id);
    if (ok) {
      setAddedId(playlistId);
      setTimeout(() => {
        setAddedId(null);
        setMenuOpen(false);
        setShowPlaylists(false);
      }, 700);
    }
  };

  return (
    <footer className="relative shrink-0 border-t border-white/10 bg-card/60 backdrop-blur-xl">
      <div
        className="absolute inset-x-0 -top-px h-[3px] cursor-pointer bg-white/10 hover:h-1"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          p.seek((e.clientX - r.left) / r.width);
        }}
      >
        <div className="h-full bg-neon shadow-[0_0_10px_#38bdf8]" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:grid sm:grid-cols-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Cover hue={p.current.hue} coverUrl={p.current.coverUrl} className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{p.current.title}</p>
            <button
              onClick={() => p.setSelectedArtist(p.current.artist.split(",")[0].trim())}
              className="block truncate text-[11px] text-white/50 hover:text-neon hover:underline"
            >
              {p.current.artist}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-5">
          <button onClick={p.toggleShuffle} className={`hidden sm:block ${p.shuffle ? "text-neon" : "text-white/55 hover:text-white"}`}>
            <Shuffle size={15} />
          </button>
          <button onClick={p.prev} className="text-white/80 hover:text-white">
            <SkipBack size={18} fill="currentColor" />
          </button>
          <button
            onClick={p.toggle}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-neon text-black shadow-[0_0_24px_rgba(56,189,248,0.6)] transition hover:scale-105"
          >
            {p.playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
          </button>
          <button onClick={p.next} className="text-white/80 hover:text-white">
            <SkipForward size={18} fill="currentColor" />
          </button>
          <button onClick={p.toggleRepeat} className={`hidden sm:block ${p.repeat ? "text-neon" : "text-white/55 hover:text-white"}`}>
            <Repeat size={15} />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 text-white/60">
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] tabular-nums md:inline-block">
            {fmt(p.time)} / {fmt(p.duration || 0)}
          </span>
          <button onClick={() => p.toggleLike(p.current.id)} className={p.likedIds.has(p.current.id) ? "text-neon" : "hover:text-neon"}>
            <Heart size={15} fill={p.likedIds.has(p.current.id) ? "currentColor" : "none"} />
          </button>
          <Volume2 size={15} className="hidden md:block" />
          <input
            type="range" min={0} max={1} step={0.01} value={p.volume}
            onChange={(e) => p.setVolume(+e.target.value)}
            className="hidden w-20 accent-[#38bdf8] md:block"
          />

          <div ref={menuRef} className="relative">
            <button
              onClick={() => { setMenuOpen(!menuOpen); setShowPlaylists(false); }}
              className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
            >
              <MoreHorizontal size={15} />
            </button>

            {menuOpen && (
              <div className="absolute bottom-9 right-0 z-50 w-48 rounded-xl border border-white/15 bg-[#161124] p-1.5 text-xs shadow-2xl">
                {p.currentUserId && (
                  <div>
                    <button
                      onClick={() => setShowPlaylists(!showPlaylists)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-neon"
                    >
                      <ListPlus size={14} /> Add to playlist
                    </button>
                    {showPlaylists && (
                      <div className="my-1 space-y-0.5 border-y border-white/10 py-1">
                        {p.playlists.map((pl) => (
                          <button
                            key={pl.id}
                            onClick={() => handleAdd(pl.id)}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] text-white/75 hover:bg-neon/15 hover:text-neon"
                          >
                            <span className="truncate">{pl.title}</span>
                            {addedId === pl.id && <Check size={12} className="text-neon" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={() => {
                    p.setSelectedArtist(p.current.artist.split(",")[0].trim());
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-white"
                >
                  <Mic2 size={14} /> Go to Artist
                </button>

                {p.current.releaseId && (
                  <button
                    onClick={() => {
                      p.setSelectedReleaseId(p.current.releaseId!);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-white"
                  >
                    <Disc3 size={14} /> Open {p.current.album}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
