"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, Heart, Clock, Trash2, Pencil, Lock, X, Check, Image as ImageIcon, ArrowUp, ArrowDown, Share2 } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";
import Equalizer from "./Equalizer";
import TrackMenu from "./TrackMenu";

type ReleaseData = {
  id: string;
  user_id: string;
  title: string;
  artist: string;
  release_type: string;
  genre?: string;
  cover_url?: string | null;
  hue: number;
  last_edited_at?: string | null;
};

const GENRES = ["Hip-Hop & Rap", "R&B & Soul", "Electronic", "Pop", "Trap", "Alternative", "Rock", "Ambient", "Other"];

function getCooldownInfo(lastEdited?: string | null) {
  if (!lastEdited) return { locked: false, label: "" };
  const unlockAt = new Date(lastEdited).getTime() + 7 * 24 * 60 * 60 * 1000;
  const diff = unlockAt - Date.now();
  if (diff <= 0) return { locked: false, label: "" };
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.ceil((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  return { locked: true, label: days > 0 ? `${days}d ${hours}h` : `${hours}h` };
}

export default function ReleaseView() {
  const { selectedReleaseId, setSelectedReleaseId, setSelectedArtist, tracks, play, toggle, current, playing, likedIds, toggleLike, currentUserId, refreshTracks, copyShareLink } = usePlayer();
  const [release, setRelease] = useState<ReleaseData | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const [editTitle, setEditTitle] = useState("");
  const [editGenre, setEditGenre] = useState("Hip-Hop & Rap");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [orderedTracks, setOrderedTracks] = useState<{ id: string; title: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedReleaseId) return;
    supabase.from("releases").select("*").eq("id", selectedReleaseId).maybeSingle().then(({ data }) => {
      if (data) setRelease(data);
    });
  }, [selectedReleaseId]);

  if (!selectedReleaseId || !release) return null;

  const relTracks = tracks
    .filter((t) => t.releaseId === release.id)
    .sort((a, b) => (a.trackNumber || 1) - (b.trackNumber || 1));

  const isPlayingRelease = relTracks.some((t) => t.id === current?.id) && playing;
  const isOwner = Boolean(currentUserId && release.user_id === currentUserId);
  const cooldown = getCooldownInfo(release.last_edited_at);

  const openEdit = () => {
    if (cooldown.locked) return;
    setError("");
    setEditTitle(release.title);
    setEditGenre(release.genre || "Hip-Hop & Rap");
    setCoverFile(null);
    setCoverPreview(release.cover_url || "");
    setOrderedTracks(relTracks.map((t) => ({ id: t.id, title: t.title })));
    setEditOpen(true);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedTracks.length) return;
    const copy = [...orderedTracks];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrderedTracks(copy);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !editTitle.trim()) return;
    setSaving(true);
    setError("");
    try {
      let coverUrl = release.cover_url || null;
      if (coverFile) {
        const path = `${currentUserId}/rel_${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: cErr } = await supabase.storage.from("covers").upload(path, coverFile);
        if (cErr) throw cErr;
        coverUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }

      const nowIso = new Date().toISOString();
      const { error: rErr } = await supabase
        .from("releases")
        .update({ title: editTitle.trim(), genre: editGenre, cover_url: coverUrl, last_edited_at: nowIso })
        .eq("id", release.id);
      if (rErr) throw rErr;

      for (let i = 0; i < orderedTracks.length; i++) {
        await supabase
          .from("tracks")
          .update({ title: orderedTracks[i].title.trim(), track_number: i + 1, album: editTitle.trim(), genre: editGenre, cover_url: coverUrl })
          .eq("id", orderedTracks[i].id);
      }

      await refreshTracks();
      setRelease({ ...release, title: editTitle.trim(), genre: editGenre, cover_url: coverUrl, last_edited_at: nowIso });
      setEditOpen(false);
    } catch (err: unknown) {
      setError(err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Cooldown active");
    } finally {
      setSaving(false);
    }
  };

  const handlePlayAll = () => {
    if (relTracks.length === 0) return;
    if (relTracks.some((t) => t.id === current?.id)) toggle();
    else play(relTracks[0].id, relTracks);
  };

  const handleDeleteRelease = async () => {
    if (!isOwner || !window.confirm(`Delete ${release.release_type} "${release.title}" and all its tracks?`)) return;
    await supabase.from("releases").delete().eq("id", release.id);
    await refreshTracks();
    setSelectedReleaseId(null);
  };
  return (
    <section className="min-w-0 space-y-6">
      <button onClick={() => setSelectedReleaseId(null)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-neon">
        <ArrowLeft size={14} /> Back to {release.artist}
      </button>

      <div className="flex flex-col items-start gap-6 rounded-2xl border border-white/10 bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 p-7 sm:flex-row sm:items-end">
        <Cover hue={release.hue} coverUrl={release.cover_url || undefined} className="h-36 w-36 shrink-0 rounded-2xl shadow-2xl ring-1 ring-white/15" />

        <div className="min-w-0 flex-1">
          <span className="rounded-full bg-neon/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-neon">
            {release.release_type}
          </span>
          <h1 className="mt-2 truncate text-3xl font-extrabold tracking-tight md:text-4xl">{release.title}</h1>
          <p className="mt-2 text-xs text-white/65">
            By{" "}
            <button onClick={() => { setSelectedReleaseId(null); setSelectedArtist(release.artist); }} className="font-bold text-white hover:text-neon hover:underline">
              {release.artist}
            </button>{" "}
            • {release.genre || "Music"} • {relTracks.length} {relTracks.length === 1 ? "track" : "tracks"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button onClick={() => copyShareLink({ release: release.id })} title="Copy release link" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-card text-white/75 hover:border-neon hover:text-neon"><Share2 size={15} /></button>
          {relTracks.length > 0 && (
            <button onClick={handlePlayAll} className="flex items-center gap-2 rounded-full bg-neon px-6 py-3 text-xs font-bold text-black shadow-md transition hover:scale-105">
              {isPlayingRelease ? <><Pause size={16} fill="currentColor" /> Pause</> : <><Play size={16} fill="currentColor" /> Play {release.release_type}</>}
            </button>
          )}
          {isOwner && (
            <>
              <button
                onClick={openEdit}
                disabled={cooldown.locked}
                title={cooldown.locked ? `Edit cooldown: unlocks in ${cooldown.label}` : `Edit ${release.release_type}`}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                  cooldown.locked
                    ? "cursor-not-allowed border-white/10 bg-card/50 text-white/35"
                    : "border-white/20 bg-card text-white hover:border-neon hover:text-neon"
                }`}
              >
                {cooldown.locked ? <><Lock size={13} /> Edit in {cooldown.label}</> : <><Pencil size={13} /> Edit</>}
              </button>
              <button onClick={handleDeleteRelease} title="Delete release" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-card text-white/60 hover:border-red-400/50 hover:text-red-400">
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-white/5 bg-card/60">
        {relTracks.map((t, i) => {
          const on = current?.id === t.id;
          return (
            <div key={t.id} onDoubleClick={() => play(t.id, relTracks)} className={`group grid grid-cols-[1.5rem_1fr_auto] sm:grid-cols-[2rem_1fr_4.5rem_1rem_3rem_auto] sm:grid-cols-[2rem_1fr_4.5rem_1rem_3rem_auto] items-center gap-4 px-4 py-3 transition hover:bg-white/5 ${on ? "bg-white/5" : ""}`}>
              <button onClick={() => play(t.id, relTracks)} className="flex h-6 items-center justify-center text-xs font-semibold text-white/50">
                <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : t.trackNumber || i + 1}</span>
                <span className="hidden text-neon group-hover:block">
                  {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                </span>
              </button>

              <div className="min-w-0">
                <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                <p className="truncate text-[11px] text-white/45">{t.artist}</p>
              </div>

              <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.plays} plays</span>
              <Clock size={13} className="hidden text-white/35 sm:block" />
              <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.duration}</span>

              <div className="flex items-center gap-2"><button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "text-white/40 hover:text-neon"}><Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} /></button><TrackMenu track={t} isOwner={isOwner} /></div>
            </div>
          );
        })}
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSave} className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-bg shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 bg-card px-6 py-4">
              <div>
                <h2 className="text-sm font-bold">Edit {release.release_type}</h2>
                <p className="text-[10px] text-amber-400">Note: Saving locks edits for 7 days to prevent spam.</p>
              </div>
              <button type="button" onClick={() => setEditOpen(false)} className="text-white/50 hover:text-white"><X size={18} /></button>
            </div>

            <div className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-[220px_1fr]">
              <label className="group relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-card hover:border-neon">
                {coverPreview ? <img src={coverPreview} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={24} className="text-white/50" />}
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition group-hover:opacity-100">
                  <span className="text-xs font-semibold text-neon">Replace cover</span>
                </div>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setCoverFile(f); if (f) setCoverPreview(URL.createObjectURL(f)); }} />
              </label>

              <div className="space-y-4">
                {error && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-400">{error}</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-white/80">Title</label>
                    <input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full rounded-xl border border-white/10 bg-card px-3.5 py-2 text-xs outline-none focus:border-neon" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-white/80">Genre</label>
                    <select value={editGenre} onChange={(e) => setEditGenre(e.target.value)} className="w-full rounded-xl border border-white/10 bg-card px-3 py-2 text-xs outline-none focus:border-neon">
                      {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-white/80">Track Order & Titles</label>
                  <div className="space-y-2 rounded-xl border border-white/10 bg-card/60 p-2.5">
                    {orderedTracks.map((t, idx) => (
                      <div key={t.id} className="flex items-center gap-2 rounded-lg bg-bg px-3 py-2">
                        <span className="w-5 text-xs font-bold text-white/40">{idx + 1}</span>
                        <input value={t.title} onChange={(e) => setOrderedTracks((prev) => prev.map((item, j) => (j === idx ? { ...item, title: e.target.value } : item)))} className="min-w-0 flex-1 bg-transparent text-xs outline-none focus:text-neon" />
                        <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="text-white/40 hover:text-white disabled:opacity-20"><ArrowUp size={13} /></button>
                        <button type="button" onClick={() => move(idx, 1)} disabled={idx === orderedTracks.length - 1} className="text-white/40 hover:text-white disabled:opacity-20"><ArrowDown size={13} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 bg-card px-6 py-3.5">
              <button type="button" onClick={() => setEditOpen(false)} className="rounded-full px-4 py-2 text-xs font-semibold text-white/60 hover:text-white">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center gap-1.5 rounded-full bg-neon px-5 py-2 text-xs font-bold text-black hover:brightness-110 disabled:opacity-50">
                <Check size={14} /> {saving ? "Saving..." : "Save & Lock for 7 Days"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
