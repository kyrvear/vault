"use client";
import { useEffect, useState } from "react";
import { X, Disc3, Image as ImageIcon, Plus, Trash2, GripVertical, Upload } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

type DraftTrack = { id: string; file: File; title: string; duration: string };

const GENRES = ["Hip-Hop & Rap", "R&B & Soul", "Electronic", "Pop", "Trap", "Alternative", "Rock", "Ambient", "Other"];

const getAudioDuration = (url: string): Promise<string> =>
  new Promise((resolve) => {
    const a = document.createElement("audio");
    a.src = url;
    a.onloadedmetadata = () => {
      const m = Math.floor(a.duration / 60);
      const s = String(Math.floor(a.duration % 60)).padStart(2, "0");
      resolve(`${m}:${s}`);
    };
    a.onerror = () => resolve("0:00");
  });

export function getReleaseType(count: number): "Single" | "EP" | "Album" {
  if (count >= 7) return "Album";
  if (count >= 4) return "EP";
  return "Single";
}

export default function ReleaseModal() {
  const { releaseOpen, setReleaseOpen, refreshTracks, currentUserId } = usePlayer();
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState("Hip-Hop & Rap");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [hue, setHue] = useState(210);
  const [drafts, setDrafts] = useState<DraftTrack[]>([]);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!releaseOpen || !currentUserId) return;
    supabase.auth.getUser().then(({ data }) => {
      const name = data.user?.user_metadata?.username || data.user?.email?.split("@")[0] || "";
      if (name && !artist) setArtist(name);
    });
  }, [releaseOpen, currentUserId, artist]);

  if (!releaseOpen) return null;

  const releaseType = getReleaseType(drafts.length);

  const handleAddFiles = async (files: FileList | File[] | null) => {
    if (!files) return;
    const added: DraftTrack[] = [];
    for (const f of Array.from(files)) {
      const url = URL.createObjectURL(f);
      const duration = await getAudioDuration(url);
      added.push({
        id: `${Date.now()}_${Math.random()}`,
        file: f,
        title: f.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
        duration,
      });
    }
    setDrafts((prev) => [...prev, ...added]);
  };

  const handleDropReorder = (toIdx: number) => {
    if (dragIdx === null || dragIdx === toIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const copy = [...drafts];
    const [moved] = copy.splice(dragIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDrafts(copy);
    setDragIdx(null);
    setOverIdx(null);
  };
  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim() || drafts.length === 0 || !currentUserId) return;
    setPublishing(true);
    setError("");
    try {
      let coverUrl: string | null = null;
      if (coverFile) {
        const coverPath = `${currentUserId}/rel_${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: cErr } = await supabase.storage.from("covers").upload(coverPath, coverFile);
        if (cErr) throw cErr;
        coverUrl = supabase.storage.from("covers").getPublicUrl(coverPath).data.publicUrl;
      }

      const { data: rel, error: rErr } = await supabase
        .from("releases")
        .insert({
          user_id: currentUserId,
          title: title.trim(),
          artist: artist.trim(),
          release_type: releaseType,
          genre,
          cover_url: coverUrl,
          hue,
        })
        .select()
        .single();
      if (rErr) throw rErr;

      for (let i = 0; i < drafts.length; i++) {
        const d = drafts[i];
        const audioPath = `${currentUserId}/${Date.now()}_${i}_${d.file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: aErr } = await supabase.storage.from("audio").upload(audioPath, d.file);
        if (aErr) throw aErr;
        const audioUrl = supabase.storage.from("audio").getPublicUrl(audioPath).data.publicUrl;

        const { error: tErr } = await supabase.from("tracks").insert({
          user_id: currentUserId,
          release_id: rel.id,
          track_number: i + 1,
          title: d.title.trim() || `Track ${i + 1}`,
          artist: artist.trim(),
          album: title.trim(),
          genre,
          duration: d.duration,
          hue,
          audio_url: audioUrl,
          cover_url: coverUrl,
        });
        if (tErr) throw tErr;
      }

      await refreshTracks();
      setTitle(""); setCoverFile(null); setCoverPreview(""); setDrafts([]);
      setReleaseOpen(false);
    } catch (err: unknown) {
      setError(err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Failed to publish release");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xl">
      <form onSubmit={handlePublish} className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/80 shadow-[0_24px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.1] bg-white/[0.04] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/[0.08] text-neon">
              <Disc3 size={16} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold">Release Studio</h2>
                <span className="rounded-full bg-neon/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-neon">
                  {releaseType} ({drafts.length} {drafts.length === 1 ? "track" : "tracks"})
                </span>
              </div>
              <p className="text-[10px] text-white/45">1–3 tracks = Single • 4–6 tracks = EP • 7+ tracks = Album</p>
            </div>
          </div>
          <button type="button" onClick={() => setReleaseOpen(false)} className="text-white/50 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="grid flex-1 gap-8 overflow-y-auto p-6 md:grid-cols-[240px_1fr]">
          <div className="space-y-4">
            <label
              className="group relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.03] transition hover:border-neon hover:bg-white/[0.06]"
              style={!coverPreview ? { backgroundImage: `linear-gradient(135deg,hsl(${hue} 75% 28%),#1a1528)` } : undefined}
            >
              {coverPreview ? (
                <>
                  <img src={coverPreview} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 opacity-0 transition group-hover:opacity-100">
                    <ImageIcon size={22} className="text-neon" />
                    <span className="mt-1 text-xs font-semibold">Replace cover</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center p-4 text-center">
                  <ImageIcon size={30} className="mb-2 text-white/50 group-hover:text-neon" />
                  <span className="text-xs font-semibold">Project Cover Art</span>
                  <span className="mt-1 text-[10px] text-white/40">Applies to all tracks in release</span>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setCoverFile(f); if (f) setCoverPreview(URL.createObjectURL(f)); }} />
            </label>

            {!coverPreview && (
              <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] p-3">
                <div className="flex justify-between text-[11px] text-white/60">
                  <span>Cover Glow</span>
                  <span className="text-neon">{hue}°</span>
                </div>
                <input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(+e.target.value)} className="mt-2 w-full accent-[#38bdf8]" />
              </div>
            )}
          </div>
          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 px-4 py-2.5 text-xs text-red-400">{error}</p>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/80">{releaseType} Title <span className="text-neon">*</span></label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project name" className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-xs outline-none transition focus:border-neon focus:bg-white/[0.07]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/80">Artist <span className="text-neon">*</span></label>
                <input required value={artist} onChange={(e) => setArtist(e.target.value)} className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-xs outline-none transition focus:border-neon focus:bg-white/[0.07]" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-white/80">Genre</label>
              <select value={genre} onChange={(e) => setGenre(e.target.value)} className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2.5 text-xs outline-none transition focus:border-neon focus:bg-white/[0.07]">
                {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDraggingFiles(true); }}
              onDragLeave={() => setDraggingFiles(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDraggingFiles(false);
                if (e.dataTransfer.files?.length) handleAddFiles(e.dataTransfer.files);
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-white/80">
                  Tracklist ({drafts.length}) {drafts.length > 1 && <span className="ml-1.5 font-normal text-white/40">• Drag ≡ to reorder</span>}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-neon/15 px-3 py-1 text-[11px] font-bold text-neon hover:bg-neon/25">
                  <Plus size={12} /> Add Audio Files
                  <input type="file" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,video/mp4" multiple className="hidden" onChange={(e) => handleAddFiles(e.target.files)} />
                </label>
              </div>

              {drafts.length === 0 ? (
                <label
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition ${
                    draggingFiles
                      ? "scale-[1.01] border-neon bg-neon/15 shadow-[0_0_25px_rgba(56,189,248,0.25)]"
                      : "border-white/15 bg-white/[0.03] hover:border-neon hover:bg-white/[0.06]"
                  }`}
                >
                  <Plus size={22} className="mb-1 text-neon" />
                  <span className="text-xs font-semibold">Drag &amp; drop or select multiple audio files</span>
                  <span className="mt-1 text-[10px] text-white/45">Add 4+ for an EP, 7+ for an Album</span>
                  <input type="file" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,video/mp4" multiple className="hidden" onChange={(e) => handleAddFiles(e.target.files)} />
                </label>
              ) : (
                <div
                  className={`space-y-2 rounded-2xl border p-2.5 transition ${
                    draggingFiles ? "border-neon bg-neon/10" : "border-white/[0.1] bg-white/[0.03]"
                  }`}
                >
                  {drafts.map((d, idx) => (
                    <div
                      key={d.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => { e.preventDefault(); setOverIdx(idx); }}
                      onDrop={(e) => { e.preventDefault(); handleDropReorder(idx); }}
                      onDragEnd={() => { setDragIdx(null); setOverIdx(null); }}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 transition ${
                        dragIdx === idx
                          ? "opacity-40 bg-white/10"
                          : overIdx === idx
                          ? "border border-neon/50 bg-neon/10"
                          : "bg-zinc-950/70 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="cursor-grab text-white/35 hover:text-white active:cursor-grabbing" title="Drag to reorder">
                        <GripVertical size={14} />
                      </span>
                      <span className="w-5 text-xs font-bold text-white/40">{idx + 1}</span>
                      <input
                        value={d.title}
                        onChange={(e) => setDrafts((prev) => prev.map((item, j) => (j === idx ? { ...item, title: e.target.value } : item)))}
                        className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none focus:text-neon"
                      />
                      <span className="text-[11px] tabular-nums text-white/40">{d.duration}</span>
                      <button type="button" onClick={() => setDrafts((prev) => prev.filter((_, j) => j !== idx))} className="text-white/40 hover:text-red-400">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.1] bg-white/[0.04] px-6 py-3.5">
          <p className="text-[11px] text-white/45">Drag tracks by ≡ to reorder before publishing.</p>
          <button type="submit" disabled={!title.trim() || drafts.length === 0 || publishing} className="flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-black shadow-lg transition hover:scale-[1.02] hover:bg-white/90 active:scale-95 disabled:opacity-40">
            <Upload size={14} /> {publishing ? `Publishing ${releaseType}...` : `Publish ${releaseType}`}
          </button>
        </div>
      </form>
    </div>
  );
}
