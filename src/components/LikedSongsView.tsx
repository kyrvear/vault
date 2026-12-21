"use client";
import { Heart, Play, Pause, Clock, Music, Plus } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";
import Equalizer from "./Equalizer";

export default function LikedSongsView() {
  const { tracks, likedIds, play, current, playing, toggleLike, toggle, playlists, createPlaylist, setSelectedPlaylistId, setSelectedArtist, setSelectedReleaseId, currentUserId } = usePlayer();
  const likedTracks = tracks.filter((t) => likedIds.has(t.id));
  const isPlayingLiked = likedTracks.some((t) => t.id === current?.id) && playing;

  const handlePlayAll = () => {
    if (likedTracks.length === 0) return;
    if (likedTracks.some((t) => t.id === current?.id)) toggle();
    else play(likedTracks[0].id, likedTracks);
  };

  const openPlaylist = (id: string) => {
    setSelectedArtist(null);
    setSelectedReleaseId(null);
    setSelectedPlaylistId(id);
  };

  return (
    <section className="space-y-7">
      {currentUserId && (
        <div>
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">Your Playlists</h2>
            <button
              onClick={createPlaylist}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-xl transition hover:border-white/30 hover:bg-white/10 active:scale-95"
            >
              <Plus size={13} className="text-neon" /> New Playlist
            </button>
          </div>
          {playlists.length === 0 ? (
            <p className="text-xs text-white/40">No custom playlists yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => openPlaylist(pl.id)}
                  className="group flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-left backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.06] active:scale-[0.98]"
                >
                  {pl.cover_url ? (
                    <img src={pl.cover_url} alt={pl.title} className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-md" />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white/45">
                      <Music size={18} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white group-hover:text-neon">{pl.title}</p>
                    <p className="text-[10px] text-white/45">{pl.isCollab ? "Collaborative" : "Playlist"}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="relative flex flex-col items-start gap-5 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/65 p-6 shadow-[0_12px_40px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.12)] backdrop-blur-2xl sm:flex-row sm:items-end sm:p-7">
        <div className="pointer-events-none absolute -left-10 -top-10 h-44 w-44 rounded-full bg-neon/15 blur-3xl" />

        <div className="relative z-10 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-neon/30 bg-gradient-to-br from-neon/25 via-sky-500/15 to-zinc-900 shadow-xl sm:h-32 sm:w-32">
          <Heart size={38} className="text-neon" fill="currentColor" />
        </div>

        <div className="relative z-10 min-w-0 flex-1">
          <span className="inline-block rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">
            Collection
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">Liked Songs</h1>
          <p className="mt-1.5 text-xs text-white/55">
            {likedTracks.length} {likedTracks.length === 1 ? "song" : "songs"} • Saved to your library
          </p>
        </div>

        {likedTracks.length > 0 && (
          <button
            onClick={handlePlayAll}
            className="relative z-10 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black shadow-lg transition hover:scale-[1.02] hover:bg-white/90 active:scale-95"
          >
            {isPlayingLiked ? <><Pause size={15} fill="currentColor" /> Pause</> : <><Play size={15} fill="currentColor" /> Play All</>}
          </button>
        )}
      </div>

      {likedTracks.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-card/60 p-8 text-center text-xs text-white/45">
          You haven&apos;t liked any songs yet. Tap the heart icon on any track to save it here.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-card/60 backdrop-blur-xl">
          {likedTracks.map((t, i) => {
            const on = current?.id === t.id;
            return (
              <div
                key={t.id}
                onDoubleClick={() => play(t.id, likedTracks)}
                className={`group grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 border-b border-white/[0.04] px-4 py-3 last:border-b-0 transition hover:bg-white/[0.05] sm:grid-cols-[1.5rem_1fr_4.5rem_1rem_3rem_auto] sm:gap-4 ${
                  on ? "bg-white/[0.06]" : ""
                }`}
              >
                <button onClick={() => play(t.id, likedTracks)} className="flex h-6 items-center justify-center text-xs text-white/45">
                  <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                  <span className="hidden text-neon group-hover:block">
                    {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                  </span>
                </button>
                <div className="flex min-w-0 items-center gap-3">
                  <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-10 w-10 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className={`truncate text-[13px] font-semibold ${on ? "text-neon" : "text-white"}`}>{t.title}</p>
                    <p className="truncate text-[11px] text-white/50">{t.artist}</p>
                  </div>
                </div>
                <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.plays}</span>
                <Clock size={13} className="hidden text-white/35 sm:block" />
                <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.duration}</span>
                <button onClick={() => toggleLike(t.id)} className="text-neon transition hover:opacity-80 active:scale-90" title="Remove from Liked Songs">
                  <Heart size={15} fill="currentColor" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
