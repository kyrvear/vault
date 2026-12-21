"use client";
import { LayoutGrid, TrendingUp, Mic2, Heart, AudioWaveform, Plus, Music } from "lucide-react";
import { usePlayer } from "./PlayerProvider";

const nav = [
  { label: "Discover", icon: LayoutGrid },
  { label: "Trends", icon: TrendingUp },
  { label: "Artists", icon: Mic2 },
];

export default function Sidebar() {
  const { activeTab, setActiveTab, tracks, likedIds, playlists, createPlaylist, selectedPlaylistId, setSelectedPlaylistId, setSelectedArtist, setSelectedReleaseId, currentUserId } = usePlayer();
  const likedCount = tracks.filter((t) => likedIds.has(t.id)).length;

  const openPlaylist = (id: string) => {
    setSelectedArtist(null);
    setSelectedReleaseId(null);
    setSelectedPlaylistId(id);
  };

  return (
    <aside className="hidden w-52 shrink-0 flex-col border-r border-white/5 bg-black/20 py-6 lg:flex">
      <div className="mb-8 flex items-center gap-2 px-5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neon text-black shadow-md">
          <AudioWaveform size={16} />
        </span>
        <span className="text-[22px] font-semibold tracking-[-0.04em] text-[#f5f5f7]">Vault.</span>
      </div>

      <nav className="space-y-0.5">
        {nav.map(({ label, icon: Icon }) => {
          const on = activeTab === label && !selectedPlaylistId;
          return (
            <button
              key={label}
              onClick={() => setActiveTab(label)}
              className={`relative flex w-full items-center gap-3 px-5 py-2.5 text-[13px] font-medium transition ${
                on ? "bg-gradient-to-r from-transparent to-neon/10 text-white" : "text-white/50 hover:text-white"
              }`}
            >
              <Icon size={16} className={on ? "text-neon" : ""} /> {label}
              {on && (
                <span className="absolute right-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-l bg-neon shadow-md" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Spotify-style Your Library section */}
      <div className="mt-6 flex min-h-0 flex-1 flex-col border-t border-white/5 px-4 pt-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-xs font-bold text-white/80">Your Library</p>
          {currentUserId && (
            <button
              onClick={createPlaylist}
              title="Create a playlist"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/5 text-white/70 transition hover:bg-neon hover:text-black"
            >
              <Plus size={14} />
            </button>
          )}
        </div>

        <div className="space-y-1 overflow-y-auto pr-1">
          {/* Liked Songs pinned card */}
          <button
            onClick={() => setActiveTab("Liked")}
            className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition hover:bg-white/5 ${
              activeTab === "Liked" && !selectedPlaylistId ? "bg-white/10" : ""
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-neon to-blue-600 text-black">
              <Heart size={15} fill="currentColor" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">Liked Songs</p>
              <p className="truncate text-[10px] text-white/45">Playlist • {likedCount} {likedCount === 1 ? "song" : "songs"}</p>
            </div>
          </button>

          {/* Custom User Playlists */}
          {playlists.map((pl) => {
            const isSelected = selectedPlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                onClick={() => openPlaylist(pl.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition hover:bg-white/5 ${
                  isSelected ? "bg-white/10" : ""
                }`}
              >
                {pl.cover_url ? (
                  <img src={pl.cover_url} alt={pl.title} className="h-9 w-9 shrink-0 rounded-md object-cover" />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-card text-white/50 ring-1 ring-white/10">
                    <Music size={15} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-xs font-semibold ${isSelected ? "text-neon" : ""}`}>{pl.title}</p>
                  <p className="truncate text-[10px] text-white/45">{pl.isCollab ? "Collaborative" : "Playlist"}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
