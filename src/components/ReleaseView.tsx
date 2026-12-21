"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, Heart, Clock, Pencil, Trash2, Lock, X, Check, Image as ImageIcon, ArrowUp, ArrowDown, Share2, Shuffle } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";
import TrackMenu from "./TrackMenu";
import Equalizer from "./Equalizer";

type Release = {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  release_type: string;
  genre: string;
  cover_url?: string | null;
  hue: number;
  created_at: string;
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export default function ReleaseView() {
  const { selectedReleaseId, setSelectedReleaseId, setSelectedArtist, tracks, play, toggle, current, playing, likedIds, toggleLike, currentUserId, refreshTracks, copyShareLink } = usePlayer();
  const [release, setRelease] = useState<Release | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedReleaseId) return;
    supabase.from("releases").select("*").eq("id", selectedReleaseId).maybeSingle().then(({ data }) => {
      if (data) setRelease(data);
    });
  }, [selectedReleaseId]);

  if (!selectedReleaseId || !release) return null;

  const releaseTracks = tracks
    .filter((t) => t.releaseId === release.id)
    .sort((a, b) => (a.trackNumber || 1) - (b.trackNumber || 1));

  const isOwner = Boolean(currentUserId && release.user_id === currentUserId);
  const elapsedMs = Date.now() - new Date(release.created_at).getTime();
  const canEdit = elapsedMs >= SEVEN_DAYS_MS;
  const msLeft = Math.max(0, SEVEN_DAYS_MS - elapsedMs);
  const daysLeft = Math.floor(msLeft / (24 * 60 * 60 * 1000));
  const hoursLeft = Math.floor((msLeft % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

  const isPlayingRelease = releaseTracks.some((t) => t.id === current?.id) && playing;

  const handlePlayAll = () => {
    if (releaseTracks.length === 0) return;
    if (releaseTracks.some((t) => t.id === current?.id)) toggle();
    else play(releaseTracks[0].id, releaseTracks);
  };

  const handleShufflePlay = () => {
    if (releaseTracks.length === 0) return;
    const shuffled = [...releaseTracks].sort(() => Math.random() - 0.5);
    play(shuffled[0].id, shuffled);
  };

  const openEdit = () => {
    setTitle(release.title);
    setArtist(release.artist);
    setGenre(release.genre);
    setCoverFile(null);
    setCoverPreview(release.cover_url || "");
    setOrderedIds(releaseTracks.map((t) => t.id));
    setEditOpen(true);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= orderedIds.length) return;
    const copy = [...orderedIds];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setOrderedIds(copy);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !canEdit) return;
    setSaving(true);
    try {
      let coverUrl = release.cover_url || null;
      if (coverFile) {
        const path = `${currentUserId}/rel_${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, coverFile);
        if (!error) coverUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }

      await supabase.from("releases").update({ title: title.trim(), artist: artist.trim(), genre, cover_url: coverUrl }).eq("id", release.id);

      for (let i = 0; i < orderedIds.length; i++) {
        await supabase.from("tracks").update({
          album: title.trim(),
          artist: artist.trim(),
          genre,
          cover_url: coverUrl,
          track_number: i + 1,
        }).eq("id", orderedIds[i]);
      }

      setRelease({ ...release, title: title.trim(), artist: artist.trim(), genre, cover_url: coverUrl });
      await refreshTracks();
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRelease = async () => {
    if (!isOwner || !window.confirm(`Delete ${release.release_type} "${release.title}" and all its tracks?`)) return;
    await supabase.from("releases").delete().eq("id", release.id);
    await refreshTracks();
    setSelectedReleaseId(null);
  };
  return (
    <section className="relative min-w-0 space-y-6">
      {/* Desktop Top Back Button */}
      <div className="hidden items-center justify-between sm:flex">
        <button
          onClick={() => setSelectedReleaseId(null)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
        >
          <ArrowLeft size={14} /> Back
        </button>
      </div>

      {/* Mobile Full-Bleed Top Artwork Fade (Cloud 9 / GUTS style) */}
      <div className="relative -mx-4 -mt-4 sm:hidden">
        <div className="relative aspect-square w-full overflow-hidden">
          <Cover
            hue={release.hue}
            coverUrl={release.cover_url || undefined}
            className="h-full w-full rounded-none object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-bg" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg via-bg/85 to-transparent" />
        </div>

        {/* Overlaid Top Glass Controls */}
        <div className="absolute inset-x-4 top-3 flex items-center justify-between">
          <button
            onClick={() => setSelectedReleaseId(null)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-xl active:scale-95"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => copyShareLink({ release: release.id })}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-xl active:scale-95"
            >
              <Share2 size={15} />
            </button>
            {isOwner && (
              <button
                onClick={handleDeleteRelease}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 backdrop-blur-xl active:scale-95"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Editorial Album Info & Controls */}
      <div className="relative z-10 -mt-12 flex flex-col items-center text-center sm:mt-0 sm:flex-row sm:items-end sm:gap-7 sm:text-left">
        <Cover
          hue={release.hue}
          coverUrl={release.cover_url || undefined}
          className="hidden h-52 w-52 shrink-0 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.75)] ring-1 ring-white/15 sm:block"
        />

        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-md border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/80 backdrop-blur-md">
            {release.release_type}
          </span>
          <h1 className="mt-2 truncate text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {release.title}
          </h1>
          <p className="mt-1 text-sm font-medium text-white/85">
            <button
              onClick={() => setSelectedArtist(release.artist.split(",")[0].trim())}
              className="hover:text-neon hover:underline"
            >
              {release.artist}
            </button>
          </p>
          <p className="mt-1 text-xs text-white/55">
            {release.genre} • {releaseTracks.length} {releaseTracks.length === 1 ? "track" : "tracks"}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
            <button
              onClick={handlePlayAll}
              className="flex items-center gap-2 rounded-full bg-white px-7 py-2.5 text-xs font-bold text-black shadow-lg transition hover:scale-[1.02] hover:bg-white/90 active:scale-95"
            >
              {isPlayingRelease ? <><Pause size={15} fill="currentColor" /> Pause</> : <><Play size={15} fill="currentColor" /> Play</>}
            </button>

            <button
              onClick={handleShufflePlay}
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-6 py-2.5 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
            >
              <Shuffle size={14} className="text-neon" /> Shuffle
            </button>

            <button
              onClick={() => copyShareLink({ release: release.id })}
              title="Copy release link"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 backdrop-blur-xl transition hover:border-neon hover:text-neon sm:flex"
            >
              <Share2 size={14} />
            </button>

            {isOwner && (
              <>
                <button
                  onClick={() => canEdit && openEdit()}
                  disabled={!canEdit}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-xl transition ${
                    canEdit
                      ? "border-white/15 bg-white/[0.08] text-white hover:border-neon hover:text-neon"
                      : "cursor-not-allowed border-white/10 bg-white/[0.04] text-white/40"
                  }`}
                >
                  {canEdit ? <><Pencil size={12} /> Edit</> : <><Lock size={12} /> Edit in {daysLeft}d {hoursLeft}h</>}
                </button>
                <button
                  onClick={handleDeleteRelease}
                  title={`Delete ${release.release_type}`}
                  className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/60 backdrop-blur-xl transition hover:border-red-400/50 hover:text-red-400 sm:flex"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Borderless Editorial Tracklist */}
      <div className="relative z-10 divide-y divide-white/[0.06] border-t border-white/[0.08]">
        {releaseTracks.map((t, i) => {
          const on = current?.id === t.id;
          return (
            <div
              key={t.id}
              onDoubleClick={() => play(t.id, releaseTracks)}
              className={`group grid grid-cols-[1.75rem_1fr_auto] items-center gap-3 px-2 py-3 transition hover:bg-white/[0.04] sm:grid-cols-[2rem_1fr_4.5rem_1rem_3rem_auto] sm:gap-4 sm:px-3 ${
                on ? "bg-white/[0.05]" : ""
              }`}
            >
              <button onClick={() => play(t.id, releaseTracks)} className="flex h-6 items-center justify-center text-xs text-white/45">
                <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : t.trackNumber || i + 1}</span>
                <span className="hidden text-neon group-hover:block">
                  {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                </span>
              </button>

              <div className="min-w-0">
                <p className={`truncate text-[13px] font-semibold ${on ? "text-neon" : "text-white"}`}>{t.title}</p>
                <p className="truncate text-[11px] text-white/45">{t.artist}</p>
              </div>

              <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.plays} plays</span>
              <Clock size={13} className="hidden text-white/30 sm:block" />
              <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.duration}</span>

              <div className="flex items-center gap-2.5 text-white/40">
                <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "hover:text-neon"}>
                  <Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                </button>
                <TrackMenu track={t} isOwner={isOwner} />
              </div>
            </div>
          );
        })}
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSaveEdit} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold">Edit {release.release_type}</h2>
              <button type="button" onClick={() => setEditOpen(false)} className="text-white/50 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon" />
                <input required value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist(s)" className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Genre" className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon" />
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/20 bg-card px-3 py-2 text-xs hover:border-neon">
                  {coverPreview ? <img src={coverPreview} alt="" className="h-7 w-7 rounded object-cover" /> : <ImageIcon size={15} className="text-neon" />}
                  <span className="truncate text-white/75">{coverFile ? coverFile.name : "Replace cover image"}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setCoverFile(f); if (f) setCoverPreview(URL.createObjectURL(f)); }} />
                </label>
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">Track Order</p>
                <div className="space-y-1.5">
                  {orderedIds.map((tid, idx) => {
                    const trk = releaseTracks.find((t) => t.id === tid);
                    if (!trk) return null;
                    return (
                      <div key={tid} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-card px-3 py-2 text-xs">
                        <span className="truncate font-medium">
                          <span className="mr-2 text-white/40">{idx + 1}.</span>
                          {trk.title}
                        </span>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveItem(idx, -1)} className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white"><ArrowUp size={13} /></button>
                          <button type="button" onClick={() => moveItem(idx, 1)} className="rounded p-1 text-white/60 hover:bg-white/10 hover:text-white"><ArrowDown size={13} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-xs font-bold text-black hover:bg-white/90 disabled:opacity-50">
                <Check size={14} /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
