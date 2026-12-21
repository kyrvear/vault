"use client";
import { useState, useRef, useEffect } from "react";
import { Shuffle, SkipBack, SkipForward, Repeat, Play, Pause, Volume2, Heart, MoreHorizontal, ListPlus, Mic2, Disc3, Check, Waves } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";
import NowPlayingModal from "./NowPlayingModal";

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function PlayerBar() {
  const p = usePlayer();
  const [menuOpen, setMenuOpen] = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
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
    <footer className="pointer-events-auto relative shrink-0 overflow-visible rounded-2xl border border-white/15 bg-zinc-900/65 shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_0_0_rgba(255,255,255,0.18)] backdrop-blur-2xl backdrop-saturate-150 sm:mx-auto sm:w-full sm:max-w-4xl sm:rounded-full sm:border-white/15 sm:bg-zinc-900/65 sm:shadow-[0_12px_40px_rgba(0,0,0,0.65),inset_0_1px_0_0_rgba(255,255,255,0.18)]">
      <div
        className="absolute inset-x-3 top-0 h-[2px] cursor-pointer overflow-hidden rounded-full bg-white/10 sm:hidden"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          p.seek((e.clientX - r.left) / r.width);
        }}
      >
        <div className="h-full bg-neon" style={{ width: `${pct}%` }} />
      </div>

      {/* Apple Music-style Compact Mobile Glass Mini-Player */}
      <div className="flex items-center justify-between gap-3 px-3 py-2 sm:hidden">
        <div onClick={() => setNowPlayingOpen(true)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
          <Cover hue={p.current.hue} coverUrl={p.current.coverUrl} className="h-9 w-9 shrink-0 rounded-lg shadow-md" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{p.current.title}</p>
            <button onClick={() => p.setSelectedArtist(p.current.artist.split(",")[0].trim())} className="block truncate text-[10px] text-white/55">
              {p.current.artist}
            </button>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 pr-1">
          <button onClick={() => p.toggleLike(p.current.id)} className={p.likedIds.has(p.current.id) ? "text-neon" : "text-white/55"}>
            <Heart size={15} fill={p.likedIds.has(p.current.id) ? "currentColor" : "none"} />
          </button>
          <button onClick={p.toggle} className="flex h-8 w-8 items-center justify-center rounded-full text-white active:scale-95">
            {p.playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" className="ml-0.5" />}
          </button>
          <button onClick={p.next} className="text-white/85 active:scale-95">
            <SkipForward size={18} fill="currentColor" />
          </button>
        </div>
      </div>

      {/* Full Desktop Player Bar */}
      <div className="hidden grid-cols-3 items-center px-5 py-2.5 sm:grid">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setNowPlayingOpen(true)} title="Full Screen Now Playing" className="group relative shrink-0 overflow-hidden rounded-full transition hover:scale-105 active:scale-95"><Cover hue={p.current.hue} coverUrl={p.current.coverUrl} className="h-10 w-10 rounded-full ring-1 ring-white/15" /></button>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{p.current.title}</p>
            <button onClick={() => p.setSelectedArtist(p.current.artist.split(",")[0].trim())} className="block truncate text-[11px] text-white/50 hover:text-neon hover:underline">
              {p.current.artist}
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-center gap-5">
            <button onClick={p.toggleShuffle} className={p.shuffle ? "text-neon" : "text-white/55 hover:text-white"}>
              <Shuffle size={14} />
            </button>
            <button onClick={p.prev} className="text-white/80 hover:text-white">
              <SkipBack size={16} fill="currentColor" />
            </button>
            <button onClick={p.toggle} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:scale-105">
              {p.playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
            </button>
            <button onClick={p.next} className="text-white/80 hover:text-white">
              <SkipForward size={16} fill="currentColor" />
            </button>
            <button onClick={p.toggleRepeat} className={p.repeat ? "text-neon" : "text-white/55 hover:text-white"}>
              <Repeat size={14} />
            </button>
          </div>
          <div
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              p.seek((e.clientX - r.left) / r.width);
            }}
            className="group flex h-2 w-full max-w-[260px] cursor-pointer items-center"
          >
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15 transition-all group-hover:h-1.5">
              <div className="h-full rounded-full bg-neon" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 text-white/60">
          <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] tabular-nums md:inline-block">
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
              <div className="absolute bottom-9 right-0 z-50 w-56 rounded-xl border border-white/15 bg-zinc-900/95 p-1.5 text-xs shadow-2xl backdrop-blur-xl">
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

                <div className="my-1 flex items-center justify-between rounded-lg px-2.5 py-1.5 text-white/85">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium">
                    <Waves size={13} className="text-neon" /> Fade
                  </span>
                  <div className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.05] p-0.5">
                    {[0, 3, 5, 8].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => p.setCrossfadeSec(sec)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                          p.crossfadeSec === sec ? "bg-white text-black" : "text-white/55 hover:text-white"
                        }`}
                      >
                        {sec === 0 ? "Off" : `${sec}s`}
                      </button>
                    ))}
                  </div>
                </div>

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
      <NowPlayingModal open={nowPlayingOpen} onClose={() => setNowPlayingOpen(false)} />
    </footer>
  );
}
