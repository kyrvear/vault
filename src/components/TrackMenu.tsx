"use client";
import { useState, useRef, useEffect } from "react";
import { MoreHorizontal, ListPlus, Check, Pencil, Trash2, Plus, ChevronRight, Repeat2, Link2 } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import type { Track } from "@/lib/data";

export default function TrackMenu({ track, isOwner = false }: { track: Track; isOwner?: boolean }) {
  const { playlists, addToPlaylist, createPlaylist, setEditingTrack, deleteTrack, currentUserId, repostedIds, toggleRepost, copyShareLink } = usePlayer();
  const [open, setOpen] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowPlaylists(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!currentUserId) return null;

  const isReposted = repostedIds.has(track.id);

  const handleAdd = async (playlistId: string) => {
    const ok = await addToPlaylist(playlistId, track.id);
    if (ok) {
      setAddedId(playlistId);
      setTimeout(() => {
        setAddedId(null);
        setOpen(false);
        setShowPlaylists(false);
      }, 700);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
          setShowPlaylists(false);
        }}
        title="More options"
        className="flex h-6 w-6 items-center justify-center rounded-md text-white/45 transition hover:bg-white/10 hover:text-white"
      >
        <MoreHorizontal size={15} />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-7 z-40 w-48 rounded-xl border border-white/15 bg-zinc-900/95 backdrop-blur-xl p-1.5 text-xs shadow-2xl"
        >
          {/* Add to Playlist submenu trigger */}
          <div className="relative">
            <button
              onClick={() => setShowPlaylists(!showPlaylists)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-neon"
            >
              <span className="flex items-center gap-2">
                <ListPlus size={14} /> Add to playlist
              </span>
              <ChevronRight size={13} className="text-white/40" />
            </button>

            {showPlaylists && (
              <div className="mt-1 space-y-0.5 border-t border-white/10 pt-1">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    onClick={() => handleAdd(pl.id)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] text-white/75 hover:bg-neon/15 hover:text-neon"
                  >
                    <span className="truncate">{pl.title}</span>
                    {addedId === pl.id && <Check size={12} className="shrink-0 text-neon" />}
                  </button>
                ))}
                <button
                  onClick={async () => {
                    setOpen(false);
                    await createPlaylist();
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold text-neon hover:bg-white/5"
                >
                  <Plus size={12} /> New playlist
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              toggleRepost(track.id);
              setOpen(false);
            }}
            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-white/10 ${
              isReposted ? "text-neon" : "text-white/85"
            }`}
          >
            <Repeat2 size={14} /> {isReposted ? "Remove repost" : "Repost"}
          </button>
          <button onClick={() => { copyShareLink({ track: track.id }); setOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-neon">
            <Link2 size={14} /> Copy link
          </button>

          {isOwner && (
            <>
              <div className="my-1 border-t border-white/10" />
              <button
                onClick={() => {
                  setEditingTrack(track);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-white"
              >
                <Pencil size={13} /> Edit track
              </button>
              <button
                onClick={() => {
                  if (window.confirm(`Delete "${track.title}"? This cannot be undone.`)) deleteTrack(track.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-red-400 hover:bg-red-500/15"
              >
                <Trash2 size={13} /> Delete track
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
