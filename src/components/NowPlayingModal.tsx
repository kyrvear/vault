"use client";
import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Heart, MoreHorizontal, Shuffle, SkipBack, SkipForward, Repeat, Play, Pause, Disc3, ListPlus, Link2, Mic2, Check, Quote, Volume2, X, Waves } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

const fmt = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type LyricLine = { time: number | null; text: string };

function parseLyrics(raw?: string): { lines: LyricLine[]; isSynced: boolean } {
  if (!raw || !raw.trim()) return { lines: [], isSynced: false };
  const rawLines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  let syncedCount = 0;
  const lines = rawLines.map((line) => {
    const match = line.match(/^\[(\d{1,2}):(\d{2})(?:\.\d+)?\]\s*(.*)$/);
    if (match) {
      syncedCount++;
      const sec = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
      return { time: sec, text: match[3] || "•••" };
    }
    return { time: null, text: line };
  });
  return { lines, isSynced: syncedCount > 0 };
}

function getEmbedUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    const ytBase = "https://youtube.com" + "/embed/";
    const vmBase = "https://vimeo.com" + "/video/";
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id ? ytBase + id + "?autoplay=1&rel=0&playsinline=1" : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop();
      return id ? ytBase + id + "?autoplay=1&rel=0&playsinline=1" : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? vmBase + id + "?autoplay=1" : null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function NowPlayingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = usePlayer();
  const [actionsOpen, setActionsOpen] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [videoMode, setVideoMode] = useState(false);

  const parsed = useMemo(() => parseLyrics(p.current?.description), [p.current?.description]);
  const embedUrl = useMemo(() => getEmbedUrl(p.current?.videoUrl), [p.current?.videoUrl]);

  useEffect(() => {
    setVideoMode(false);
  }, [p.current?.id, open]);

  if (!open || !p.current || typeof document === "undefined") return null;

  const pct = p.duration ? (p.time / p.duration) * 100 : 0;
  const remaining = Math.max(0, (p.duration || 0) - p.time);
  const isLiked = p.likedIds.has(p.current.id);

  let activeLineIdx = -1;
  if (parsed.isSynced) {
    for (let i = 0; i < parsed.lines.length; i++) {
      const t = parsed.lines[i].time;
      if (t !== null && p.time >= t) activeLineIdx = i;
    }
  }

  const switchToVideo = () => {
    if (p.playing) p.toggle();
    setShowLyrics(false);
    setVideoMode(true);
  };

  const switchToSong = () => {
    setVideoMode(false);
  };

  const handleAdd = async (playlistId: string) => {
    const ok = await p.addToPlaylist(playlistId, p.current.id);
    if (ok) {
      setAddedId(playlistId);
      setTimeout(() => {
        setAddedId(null);
        setActionsOpen(false);
        setShowPlaylists(false);
      }, 700);
    }
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-zinc-950 px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-10 sm:py-8">
      {p.current.coverUrl ? (
        <img
          src={p.current.coverUrl}
          alt=""
          className={`pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover blur-3xl saturate-200 transition-opacity duration-700 ${
            showLyrics ? "opacity-50" : "opacity-40"
          }`}
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-0 opacity-45 blur-3xl"
          style={{ backgroundImage: `radial-gradient(circle at 50% 35%, hsl(${p.current.hue} 85% 45%), #09090b 75%)` }}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-zinc-950/55 to-black/85" />

      {/* Top Bar: Close + Apple Music-Style Song | Video Toggle + Volume/Lyrics */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <button
          onClick={onClose}
          title="Close Full Screen"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/85 backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
        >
          <ChevronDown size={20} className="sm:hidden" />
          <X size={17} className="hidden sm:block" />
        </button>

        {embedUrl ? (
          <div className="flex items-center rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-2xl">
            <button
              onClick={switchToSong}
              className={`rounded-full px-4 py-1 text-xs font-semibold transition ${
                !videoMode ? "bg-white text-black shadow-sm" : "text-white/70 hover:text-white"
              }`}
            >
              Song
            </button>
            <button
              onClick={switchToVideo}
              className={`rounded-full px-4 py-1 text-xs font-semibold transition ${
                videoMode ? "bg-white text-black shadow-sm" : "text-white/70 hover:text-white"
              }`}
            >
              Video
            </button>
          </div>
        ) : (
          <div className={`flex items-center gap-2 transition-all duration-300 ${showLyrics ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"}`}>
            <Cover hue={p.current.hue} coverUrl={p.current.coverUrl} className="h-6 w-6 rounded-md" />
            <span className="max-w-[200px] truncate text-xs font-semibold text-white/90">{p.current.title}</span>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 backdrop-blur-xl sm:flex">
            <Volume2 size={14} className="text-white/75" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={p.volume}
              onChange={(e) => p.setVolume(+e.target.value)}
              className="w-24 accent-white"
            />
          </div>

          {!videoMode && (
            <button
              onClick={() => setShowLyrics(!showLyrics)}
              title="Lyrics & Liner Notes"
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-300 active:scale-95 sm:hidden ${
                showLyrics ? "border-neon/50 bg-neon/20 text-neon" : "border-white/15 bg-white/[0.08] text-white/75"
              }`}
            >
              <Quote size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Center Stage: Widescreen Music Video OR Cover Art <-> Full-Bleed Lyrics */}
      <div className="relative z-10 my-4 flex min-h-0 flex-1 items-center justify-center">
        {videoMode && embedUrl ? (
          <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-black shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
            <div className="aspect-video w-full">
              <iframe
                src={embedUrl}
                title={`${p.current.title} Music Video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
            {p.current.videoUrl && (
              <div className="flex items-center justify-between border-t border-white/10 bg-zinc-950/90 px-4 py-2 text-[11px] text-white/50">
                <span>{p.current.title} — Official Video</span>
                <a href={p.current.videoUrl} target="_blank" rel="noreferrer" className="font-semibold text-neon hover:underline">
                  Open source ↗
                </a>
              </div>
            )}
          </div>
        ) : (
          <>
            <div
              className={`w-full max-w-[320px] transition-all duration-500 ease-out sm:max-w-[360px] ${
                showLyrics ? "pointer-events-none scale-90 opacity-0 blur-md" : "scale-100 opacity-100 blur-0"
              }`}
            >
              <Cover
                hue={p.current.hue}
                coverUrl={p.current.coverUrl}
                className={`aspect-square w-full rounded-3xl shadow-[0_28px_70px_rgba(0,0,0,0.75)] ring-1 ring-white/15 transition-transform duration-300 ${
                  p.playing ? "scale-100" : "scale-[0.94]"
                }`}
              />
            </div>

            <div
              className={`lyrics-mask absolute inset-0 mx-auto flex max-w-2xl flex-col justify-center overflow-y-auto px-2 py-8 transition-all duration-500 ease-out ${
                showLyrics ? "scale-100 opacity-100 blur-0" : "pointer-events-none scale-105 opacity-0 blur-md"
              }`}
            >
              {parsed.lines.length === 0 ? (
                <p className="text-center text-sm font-medium text-white/40 sm:text-base">No lyrics or liner notes added yet.</p>
              ) : (
                <div className="my-auto space-y-4 sm:space-y-5">
                  {parsed.lines.map((line, i) => {
                    const isActive = parsed.isSynced && i === activeLineIdx;
                    return (
                      <p
                        key={i}
                        onClick={() => {
                          if (line.time !== null && p.duration) p.seek(line.time / p.duration);
                        }}
                        className={`text-2xl font-bold leading-snug tracking-tight transition-all duration-300 sm:text-3xl ${
                          parsed.isSynced
                            ? isActive
                              ? "scale-[1.02] text-white drop-shadow-[0_2px_16px_rgba(255,255,255,0.25)]"
                              : "cursor-pointer text-white/30 hover:text-white/60"
                            : "text-white/90"
                        }`}
                      >
                        {line.text}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {/* Bottom Track Info, Scrubber, Controls & Desktop Corner Lyrics Button */}
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div className="hidden w-12 sm:block" />

        <div className="mx-auto w-full max-w-[380px] space-y-5">
          <div className={`transition-all duration-300 ${showLyrics || videoMode ? "hidden" : "block"}`}>
            {p.current.releaseId && (
              <button
                onClick={() => {
                  p.setSelectedReleaseId(p.current.releaseId!);
                  onClose();
                }}
                className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
              >
                <Disc3 size={12} className="text-neon" /> {p.current.album}
              </button>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-2xl font-bold tracking-tight text-white">{p.current.title}</h2>
                <button
                  onClick={() => {
                    p.setSelectedArtist(p.current.artist.split(",")[0].trim());
                    onClose();
                  }}
                  className="mt-0.5 block truncate text-sm font-medium text-white/60 hover:text-neon"
                >
                  {p.current.artist}
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  onClick={() => p.toggleLike(p.current.id)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-xl transition active:scale-95 ${
                    isLiked ? "border-neon/40 bg-neon/15 text-neon" : "border-white/15 bg-white/[0.07] text-white/75 hover:text-white"
                  }`}
                >
                  <Heart size={18} fill={isLiked ? "currentColor" : "none"} />
                </button>

                <button
                  onClick={() => { setActionsOpen(!actionsOpen); setShowPlaylists(false); }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white/85 backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
            </div>
          </div>

          {!videoMode && (
            <>
              <div>
                <div
                  className="group relative flex h-5 cursor-pointer items-center"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    p.seek((e.clientX - r.left) / r.width);
                  }}
                >
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-neon shadow-[0_0_12px_#38bdf8]" style={{ width: `${pct}%` }} />
                  </div>
                  <div
                    className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow-md"
                    style={{ left: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-medium tabular-nums text-white/50">
                  <span>{fmt(p.time)}</span>
                  <span>-{fmt(remaining)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-full border border-white/15 bg-zinc-900/70 px-6 py-3.5 shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_0_0_rgba(255,255,255,0.18)] backdrop-blur-2xl">
                <button onClick={p.toggleShuffle} className={p.shuffle ? "text-neon" : "text-white/50 hover:text-white active:scale-95"}>
                  <Shuffle size={18} />
                </button>
                <button onClick={p.prev} className="text-white transition hover:scale-105 active:scale-95">
                  <SkipBack size={26} fill="currentColor" />
                </button>
                <button
                  onClick={p.toggle}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 active:scale-95"
                >
                  {p.playing ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" className="ml-0.5" />}
                </button>
                <button onClick={p.next} className="text-white transition hover:scale-105 active:scale-95">
                  <SkipForward size={26} fill="currentColor" />
                </button>
                <button onClick={p.toggleRepeat} className={p.repeat ? "text-neon" : "text-white/50 hover:text-white active:scale-95"}>
                  <Repeat size={18} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Desktop Bottom-Right Lyrics Pill */}
        {!videoMode ? (
          <button
            onClick={() => setShowLyrics(!showLyrics)}
            title="Lyrics & Liner Notes"
            className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition active:scale-95 sm:flex ${
              showLyrics ? "border-neon/50 bg-neon/20 text-neon" : "border-white/15 bg-white/[0.08] text-white/80 hover:bg-white/15"
            }`}
          >
            <Quote size={16} />
          </button>
        ) : (
          <div className="hidden w-12 sm:block" />
        )}
      </div>

      {actionsOpen && (
        <div onClick={() => setActionsOpen(false)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl border border-white/15 bg-zinc-900/90 p-3 text-xs shadow-2xl backdrop-blur-2xl">
            {p.currentUserId && (
              <div>
                <button
                  onClick={() => setShowPlaylists(!showPlaylists)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-medium text-white hover:bg-white/10"
                >
                  <ListPlus size={16} className="text-neon" /> Add to playlist
                </button>
                {showPlaylists && (
                  <div className="my-1 space-y-1 border-y border-white/10 py-1.5 pl-4">
                    {p.playlists.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={() => handleAdd(pl.id)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-white/80 hover:bg-white/10"
                      >
                        <span className="truncate">{pl.title}</span>
                        {addedId === pl.id && <Check size={14} className="text-neon" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="my-1 flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-white">
              <span className="flex items-center gap-3 font-medium">
                <Waves size={16} className="text-neon" /> Crossfade
              </span>
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] p-0.5">
                {[0, 3, 5, 8].map((sec) => (
                  <button
                    key={sec}
                    onClick={() => p.setCrossfadeSec(sec)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      p.crossfadeSec === sec ? "bg-white text-black" : "text-white/60 hover:text-white"
                    }`}
                  >
                    {sec === 0 ? "Off" : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => { p.copyShareLink({ track: p.current.id }); setActionsOpen(false); }}
              className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-medium text-white hover:bg-white/10"
            >
              <Link2 size={16} className="text-neon" /> Copy share link
            </button>

            <button
              onClick={() => { p.setSelectedArtist(p.current.artist.split(",")[0].trim()); setActionsOpen(false); onClose(); }}
              className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-medium text-white hover:bg-white/10"
            >
              <Mic2 size={16} className="text-neon" /> Go to Artist
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
