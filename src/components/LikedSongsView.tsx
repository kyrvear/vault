"use client";
import { Heart, Play, Pause, Clock, Music, Plus } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";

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
    <section className="space-y-6">
      {currentUserId && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">Your Playlists</h2>
            <button onClick={createPlaylist} className="inline-flex items-center gap-1 rounded-full bg-neon/15 px-3 py-1 text-xs font-bold text-neon hover:bg-neon/25">
              <Plus size={13} /> New Playlist
            </button>
          </div>
          {playlists.length === 0 ? (
            <p className="text-xs text-white/45">No custom playlists yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {playlists.map((pl) => (
                <button key={pl.id} onClick={() => openPlaylist(pl.id)} className="flex items-center gap-3 rounded-xl border border-white/5 bg-card p-2.5 text-left transition hover:border-neon/40">
                  {pl.cover_url ? (
                    <img src={pl.cover_url} alt={pl.title} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white/45">
                      <Music size={18} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{pl.title}</p>
                    <p className="text-[10px] text-white/45">Playlist</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col items-start gap-5 rounded-2xl border border-white/10 bg-gradient-to-r from-[#0c2338] via-[#171636] to-[#1a1528] p-6 sm:flex-row sm:items-end sm:p-7">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-neon to-blue-600 shadow-[0_0_40px_rgba(56,189,248,0.35)] sm:h-32 sm:w-32">
          <Heart size={40} className="text-black" fill="currentColor" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neon">Playlist</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">Liked Songs</h1>
          <p className="mt-2 text-xs text-white/60">
            {likedTracks.length} {likedTracks.length === 1 ? "song" : "songs"} • Plays straight through until the end
          </p>
        </div>
        {likedTracks.length > 0 && (
          <button onClick={handlePlayAll} className="flex items-center gap-2 rounded-full bg-neon px-6 py-3 text-xs font-bold text-black shadow-[0_0_24px_rgba(56,189,248,0.5)] transition hover:scale-105">
            {isPlayingLiked ? <><Pause size={16} fill="currentColor" /> Pause</> : <><Play size={16} fill="currentColor" /> Play All</>}
          </button>
        )}
      </div>

      {likedTracks.length === 0 ? (
        <div className="rounded-xl border border-white/5 bg-card p-8 text-center text-xs text-white/50">
          You haven&apos;t liked any songs yet. Tap the heart icon on any track to build your playlist.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/5 bg-card/60">
          {likedTracks.map((t, i) => {
            const on = current?.id === t.id;
            return (
              <div key={t.id} onDoubleClick={() => play(t.id, likedTracks)} className={`group grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 transition hover:bg-white/5 sm:grid-cols-[1.5rem_1fr_4.5rem_1rem_3rem_auto] sm:gap-4 ${on ? "bg-white/5" : ""}`}>
                <button onClick={() => play(t.id, likedTracks)} className="flex h-6 items-center justify-center text-xs text-white/50">
                  <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? "♪" : i + 1}</span>
                  <span className="hidden text-neon group-hover:block">{on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span>
                </button>
                <div className="flex min-w-0 items-center gap-3">
                  <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                    <p className="truncate text-[11px] text-white/45">{t.artist}</p>
                  </div>
                </div>
                <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.plays}</span>
                <Clock size={13} className="hidden text-white/35 sm:block" />
                <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.duration}</span>
                <button onClick={() => toggleLike(t.id)} className="text-neon hover:opacity-80" title="Remove from Liked Songs">
                  <Heart size={14} fill="currentColor" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
