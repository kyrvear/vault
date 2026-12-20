"use client";
import { useEffect, useState } from "react";
import { Music, Play, Pause, Pencil, Trash2, Search, Plus, Check, X, Image as ImageIcon, Clock, GripVertical } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";

export default function PlaylistView() {
  const { selectedPlaylistId, setSelectedPlaylistId, playlists, refreshPlaylists, tracks, play, toggle, current, playing, currentUserId } = usePlayer();
  const [playlistTrackIds, setPlaylistTrackIds] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [findQuery, setFindQuery] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [saving, setSaving] = useState(false);

  const playlist = playlists.find((p) => p.id === selectedPlaylistId);

  const loadPlaylistTracks = async (pid: string) => {
    const { data } = await supabase.from("playlist_tracks").select("track_id").eq("playlist_id", pid).order("position", { ascending: true });
    if (data) setPlaylistTrackIds(data.map((r) => r.track_id));
  };

  useEffect(() => {
    if (selectedPlaylistId) loadPlaylistTracks(selectedPlaylistId);
  }, [selectedPlaylistId]);

  if (!selectedPlaylistId || !playlist) return null;

  const isOwner = Boolean(currentUserId && playlist.user_id === currentUserId);
  const playlistTracks = playlistTrackIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const isPlayingPlaylist = playlistTracks.some((t) => t.id === current?.id) && playing;

  const handlePlayAll = () => {
    if (playlistTracks.length === 0) return;
    if (playlistTracks.some((t) => t.id === current?.id)) toggle();
    else play(playlistTracks[0].id, playlistTracks);
  };

  const handleDrop = async (targetIdx: number) => {
    if (!isOwner || dragIndex === null || dragIndex === targetIdx) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    const reordered = [...playlistTrackIds];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(targetIdx, 0, moved);

    setPlaylistTrackIds(reordered);
    setDragIndex(null);
    setOverIndex(null);

    await Promise.all(
      reordered.map((trackId, idx) =>
        supabase.from("playlist_tracks").update({ position: idx + 1 }).match({ playlist_id: playlist.id, track_id: trackId })
      )
    );
  };

  const addTrackToPlaylist = async (trackId: string) => {
    if (!isOwner) return;
    setPlaylistTrackIds((prev) => [...prev, trackId]);
    await supabase.from("playlist_tracks").insert({
      playlist_id: playlist.id,
      track_id: trackId,
      position: playlistTrackIds.length + 1,
    });
  };

  const removeTrackFromPlaylist = async (trackId: string) => {
    if (!isOwner) return;
    const nextIds = playlistTrackIds.filter((id) => id !== trackId);
    setPlaylistTrackIds(nextIds);
    await supabase.from("playlist_tracks").delete().match({ playlist_id: playlist.id, track_id: trackId });
  };

  const openEdit = () => {
    setEditTitle(playlist.title);
    setCoverFile(null);
    setCoverPreview(playlist.cover_url || "");
    setEditOpen(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !editTitle.trim()) return;
    setSaving(true);
    try {
      let coverUrl = playlist.cover_url || null;
      if (coverFile) {
        const path = `${currentUserId}/pl_${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, coverFile);
        if (!error) coverUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }
      await supabase.from("playlists").update({ title: editTitle.trim(), cover_url: coverUrl }).eq("id", playlist.id);
      await refreshPlaylists();
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlaylist = async () => {
    if (!isOwner || !window.confirm(`Delete playlist "${playlist.title}"?`)) return;
    await supabase.from("playlists").delete().eq("id", playlist.id);
    await refreshPlaylists();
    setSelectedPlaylistId(null);
  };

  const suggestions = tracks.filter(
    (t) =>
      !playlistTrackIds.includes(t.id) &&
      (t.title.toLowerCase().includes(findQuery.toLowerCase()) || t.artist.toLowerCase().includes(findQuery.toLowerCase()))
  );
  return (
    <section className="min-w-0 space-y-6">
      <div className="flex flex-col items-start gap-6 rounded-2xl border border-white/10 bg-gradient-to-r from-[#0d192b] via-[#1b1233] to-[#1a1528] p-7 sm:flex-row sm:items-end">
        {playlist.cover_url ? (
          <img src={playlist.cover_url} alt={playlist.title} className="h-36 w-36 shrink-0 rounded-2xl object-cover shadow-2xl ring-1 ring-white/15" />
        ) : (
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl bg-card text-white/30 shadow-2xl ring-1 ring-white/10">
            <Music size={52} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neon">Playlist</span>
          <h1
            onClick={() => isOwner && openEdit()}
            className={`mt-1 truncate text-3xl font-extrabold tracking-tight md:text-5xl ${isOwner ? "cursor-pointer hover:text-neon" : ""}`}
          >
            {playlist.title}
          </h1>
          <p className="mt-2.5 text-xs text-white/60">
            {playlistTracks.length} {playlistTracks.length === 1 ? "song" : "songs"} {isOwner && playlistTracks.length > 1 ? "• Drag rows to reorder" : ""}
          </p>

          {isOwner && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button onClick={openEdit} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white hover:border-neon hover:text-neon">
                <Pencil size={12} /> Name &amp; details
              </button>
              <button onClick={handleDeletePlaylist} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/60 hover:border-red-400/50 hover:text-red-400">
                <Trash2 size={12} /> Delete
              </button>
            </div>
          )}
        </div>

        {playlistTracks.length > 0 && (
          <button onClick={handlePlayAll} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-neon text-black shadow-[0_0_24px_rgba(56,189,248,0.5)] transition hover:scale-105">
            {isPlayingPlaylist ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
          </button>
        )}
      </div>

      {playlistTracks.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-white/5 bg-card/60">
          {playlistTracks.map((t, i) => {
            const on = current?.id === t.id;
            const isDragging = dragIndex === i;
            const isDropTarget = overIndex === i && dragIndex !== null && dragIndex !== i;
            return (
              <div
                key={t.id}
                draggable={isOwner}
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (overIndex !== i) setOverIndex(i);
                }}
                onDragLeave={() => {
                  if (overIndex === i) setOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(i);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDoubleClick={() => play(t.id, playlistTracks)}
                className={`group grid grid-cols-[2.2rem_1fr_auto] sm:grid-cols-[2.5rem_1fr_4.5rem_1rem_3rem_auto] items-center gap-4 px-4 py-2.5 transition hover:bg-white/5 ${
                  on ? "bg-white/5" : ""
                } ${isDragging ? "opacity-40" : ""} ${isDropTarget ? "border-t-2 border-neon bg-neon/5" : ""}`}
              >
                <div className="flex items-center gap-1">
                  {isOwner && (
                    <GripVertical size={13} className="cursor-grab text-white/25 opacity-0 transition group-hover:opacity-100 active:cursor-grabbing" />
                  )}
                  <button onClick={() => play(t.id, playlistTracks)} className="flex h-6 w-5 items-center justify-center text-xs text-white/50">
                    <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? "♪" : i + 1}</span>
                    <span className="hidden text-neon group-hover:block">
                      {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                    </span>
                  </button>
                </div>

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

                {isOwner && (
                  <button onClick={() => removeTrackFromPlaylist(t.id)} title="Remove from playlist" className="text-white/40 hover:text-red-400">
                    <X size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {isOwner && (
        <div className="border-t border-white/10 pt-6">
          <h2 className="mb-3 text-base font-bold">Let&apos;s find something for your playlist</h2>
          <div className="relative mb-4 max-w-sm">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Search for songs on Vault."
              className="w-full rounded-xl border border-white/10 bg-card py-2.5 pl-9 pr-8 text-xs outline-none placeholder:text-white/35 focus:border-neon"
            />
            {findQuery && (
              <button onClick={() => setFindQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                <X size={13} />
              </button>
            )}
          </div>

          <div className="space-y-1">
            {suggestions.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl px-3 py-2 transition hover:bg-white/5">
                <div className="flex min-w-0 items-center gap-3">
                  <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{t.title}</p>
                    <p className="truncate text-[11px] text-white/45">{t.artist}</p>
                  </div>
                </div>
                <button onClick={() => addTrackToPlaylist(t.id)} className="inline-flex items-center gap-1 rounded-full border border-white/20 px-4 py-1 text-xs font-bold text-white transition hover:border-neon hover:text-neon">
                  <Plus size={12} /> Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSaveDetails} className="w-full max-w-md rounded-2xl border border-white/15 bg-bg p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-bold">Edit details</h2>
              <button type="button" onClick={() => setEditOpen(false)} className="text-white/50 hover:text-white"><X size={18} /></button>
            </div>
            <div className="flex items-center gap-4">
              <label className="group relative flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-card hover:border-neon">
                {coverPreview ? <img src={coverPreview} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={22} className="text-white/50 group-hover:text-neon" />}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setCoverFile(f); if (f) setCoverPreview(URL.createObjectURL(f)); }} />
              </label>
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-semibold text-white/80">Playlist Name</label>
                <input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setEditOpen(false)} className="rounded-full px-4 py-2 text-xs font-semibold text-white/60 hover:text-white">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center gap-1.5 rounded-full bg-neon px-5 py-2 text-xs font-bold text-black hover:brightness-110 disabled:opacity-50">
                <Check size={14} /> {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
