"use client";
import { useEffect, useRef, useState } from "react";
import { X, Upload, Music, Image as ImageIcon, Play, Pause, Globe, Lock, Download, AudioWaveform, Check } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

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

export default function UploadModal() {
  const { uploadOpen, setUploadOpen, editingTrack, setEditingTrack, refreshTracks, currentUserId } = usePlayer();
  const previewAudio = useRef<HTMLAudioElement>(null);
  const isOpen = uploadOpen || Boolean(editingTrack);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState("Hip-Hop & Rap");
  const [tagsInput, setTagsInput] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [allowDownload, setAllowDownload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [hue, setHue] = useState(280);
  const [saving, setSaving] = useState(false);
  const [draggingAudio, setDraggingAudio] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError(""); setFile(null); setCoverFile(null); setPreviewPlaying(false);
    if (editingTrack) {
      setTitle(editingTrack.title); setArtist(editingTrack.artist); setGenre(editingTrack.genre || "Hip-Hop & Rap");
      setTagsInput((editingTrack.tags || []).join(", ")); setDescription(editingTrack.description || "");
      setVideoUrl(editingTrack.videoUrl || "");
      setIsPublic(editingTrack.isPublic ?? true); setAllowDownload(editingTrack.allowDownload ?? false);
      setCoverPreview(editingTrack.coverUrl || ""); setAudioPreviewUrl(editingTrack.src); setHue(editingTrack.hue ?? 280);
    } else {
      setTitle(""); setGenre("Hip-Hop & Rap"); setTagsInput(""); setDescription(""); setVideoUrl("");
      setIsPublic(true); setAllowDownload(false); setCoverPreview(""); setAudioPreviewUrl("");
      supabase.auth.getUser().then(({ data }) => {
        setArtist(data.user?.user_metadata?.username || data.user?.email?.split("@")[0] || "");
      });
    }
  }, [isOpen, editingTrack]);

  if (!isOpen) return null;

  const close = () => { if (previewAudio.current) previewAudio.current.pause(); setUploadOpen(false); setEditingTrack(null); };
  const handleAudio = (f: File | null) => {
    setFile(f); setPreviewPlaying(false);
    if (f) { setAudioPreviewUrl(URL.createObjectURL(f)); if (!title) setTitle(f.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ")); }
  };
  const handleCover = (f: File | null) => { setCoverFile(f); if (f) setCoverPreview(URL.createObjectURL(f)); };
  const togglePreview = () => {
    const a = previewAudio.current; if (!a) return;
    if (previewPlaying) { a.pause(); setPreviewPlaying(false); } else { a.play(); setPreviewPlaying(true); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !artist || !currentUserId || (!editingTrack && !file)) return;
    setSaving(true); setError("");
    if (previewAudio.current) previewAudio.current.pause();
    try {
      let audioUrl = editingTrack?.src || "";
      let duration = editingTrack?.duration || "0:00";
      if (file) {
        duration = await getAudioDuration(audioPreviewUrl);
        const audioPath = `${currentUserId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: audioErr } = await supabase.storage.from("audio").upload(audioPath, file);
        if (audioErr) throw audioErr;
        audioUrl = supabase.storage.from("audio").getPublicUrl(audioPath).data.publicUrl;
      }
      let coverUrl: string | null = editingTrack?.coverUrl || null;
      if (coverFile) {
        const coverPath = `${currentUserId}/${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: coverErr } = await supabase.storage.from("covers").upload(coverPath, coverFile);
        if (coverErr) throw coverErr;
        coverUrl = supabase.storage.from("covers").getPublicUrl(coverPath).data.publicUrl;
      }
      const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      const payload = { title: title.trim(), artist: artist.trim(), genre, tags, description: description.trim(), video_url: videoUrl.trim() || null, is_public: isPublic, allow_download: allowDownload, duration, hue, audio_url: audioUrl, cover_url: coverUrl };
      if (editingTrack) {
        const { error: dbErr } = await supabase.from("tracks").update(payload).eq("id", editingTrack.id);
        if (dbErr) throw dbErr;
      } else {
        const { error: dbErr } = await supabase.from("tracks").insert({ ...payload, user_id: currentUserId });
        if (dbErr) throw dbErr;
      }
      await refreshTracks(); close();
    } catch (err: unknown) {
      setError(err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Failed to save");
    } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xl">
      <form onSubmit={handleSubmit} className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/80 shadow-[0_24px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-neon text-black">
              <AudioWaveform size={14} />
            </span>
            <h2 className="text-sm font-bold">{editingTrack ? "Edit track" : "Track info"}</h2>
          </div>

          <div className="flex items-center gap-3">
            {audioPreviewUrl && (
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-bg px-3 py-1 text-xs">
                <button type="button" onClick={togglePreview} className="text-neon hover:scale-110">
                  {previewPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                </button>
                <span className="max-w-[160px] truncate text-white/80">{file ? file.name : title}</span>
                <label className="cursor-pointer font-semibold text-neon hover:underline">
                  Replace file
                  <input type="file" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,video/mp4" className="hidden" onChange={(e) => handleAudio(e.target.files?.[0] || null)} />
                </label>
              </div>
            )}
            <button type="button" onClick={close} className="text-white/50 hover:text-white"><X size={18} /></button>
          </div>
        </div>

        <div className="grid flex-1 gap-8 overflow-y-auto p-6 md:grid-cols-[260px_1fr]">
          <div className="space-y-4">
            <label
              className="group relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/15 bg-white/[0.03] backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.06] transition hover:border-neon"
              style={!coverPreview ? { backgroundImage: `linear-gradient(135deg,hsl(${hue} 70% 25%),#1a1528)` } : undefined}
            >
              {coverPreview ? (
                <>
                  <img src={coverPreview} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 opacity-0 transition group-hover:opacity-100">
                    <ImageIcon size={24} className="text-neon" />
                    <span className="mt-1.5 text-xs font-semibold">Replace image</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center p-4 text-center">
                  <ImageIcon size={32} className="mb-2 text-white/50 group-hover:text-neon" />
                  <span className="text-xs font-semibold">Add new artwork</span>
                  <span className="mt-1 text-[10px] text-white/40">JPG or PNG, square recommended</span>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCover(e.target.files?.[0] || null)} />
            </label>

            {!coverPreview && (
              <div className="rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] p-3">
                <div className="flex justify-between text-[11px] text-white/60">
                  <span>Fallback Cover Glow</span>
                  <span className="text-neon">{hue}°</span>
                </div>
                <input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(+e.target.value)} className="mt-2 w-full accent-[#38bdf8]" />
              </div>
            )}
          </div>

          <div className="space-y-4">
            {error && <p className="rounded-xl bg-red-500/15 px-4 py-2.5 text-xs text-red-400">{error}</p>}

            {!editingTrack && !file && (
              <label
                onDragOver={(e) => { e.preventDefault(); setDraggingAudio(true); }}
                onDragLeave={() => setDraggingAudio(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingAudio(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) handleAudio(dropped);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  draggingAudio
                    ? "scale-[1.01] border-neon bg-neon/15 shadow-[0_0_25px_rgba(56,189,248,0.25)]"
                    : "border-white/20 bg-white/[0.03] hover:border-neon hover:bg-white/[0.06]"
                }`}
              >
                <Music size={26} className="mb-2 text-neon" />
                <span className="text-xs font-bold">Drag & drop or select your audio file</span>
                <span className="mt-1 text-[11px] text-white/50">Supports MP3, WAV, FLAC, M4A</span>
                <input type="file" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,video/mp4" className="hidden" onChange={(e) => handleAudio(e.target.files?.[0] || null)} />
              </label>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">Title <span className="text-neon">*</span></label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name your track" className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-4 py-2.5 text-xs outline-none focus:border-neon" />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">Main Artist(s) <span className="text-neon">*</span></label>
              <input required value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist name" className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-4 py-2.5 text-xs outline-none focus:border-neon" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/80">Genre</label>
                <select value={genre} onChange={(e) => setGenre(e.target.value)} className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-3.5 py-2.5 text-xs outline-none focus:border-neon">
                  {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/80">Additional tags</label>
                <input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="dark, melodic, 140bpm" className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-4 py-2.5 text-xs outline-none focus:border-neon" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">Description</label>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your track" className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-4 py-2.5 text-xs outline-none focus:border-neon" />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">Music Video Link <span className="font-normal text-white/40">(Optional • YouTube or Vimeo)</span></label>
              <input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com... or https://youtu.be..." className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-4 py-2.5 text-xs outline-none focus:border-neon" />
            </div>

            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <button type="button" onClick={() => setIsPublic(!isPublic)} className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] p-3 text-left transition hover:border-white/25">
                {isPublic ? <Globe size={18} className="shrink-0 text-neon" /> : <Lock size={18} className="shrink-0 text-amber-400" />}
                <div>
                  <p className="text-xs font-semibold">{isPublic ? "Public" : "Private"}</p>
                  <p className="text-[10px] text-white/45">{isPublic ? "Anyone will be able to listen to this track." : "Only your account can see & listen."}</p>
                </div>
              </button>

              <button type="button" onClick={() => setAllowDownload(!allowDownload)} className="flex items-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] p-3 text-left transition hover:border-white/25">
                <Download size={18} className={`shrink-0 ${allowDownload ? "text-neon" : "text-white/40"}`} />
                <div>
                  <p className="text-xs font-semibold">{allowDownload ? "Downloads Enabled" : "Streaming Only"}</p>
                  <p className="text-[10px] text-white/45">{allowDownload ? "Listeners can download file" : "Direct downloads disabled"}</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.1] bg-white/[0.04] backdrop-blur-md transition focus:border-white/30 focus:bg-white/[0.07] px-6 py-3.5">
          <p className="text-[11px] text-white/45"><span className="text-neon">*</span> Required fields</p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={close} className="rounded-full px-4 py-2 text-xs font-semibold text-white/60 hover:text-white">Cancel</button>
            <button type="submit" disabled={(!editingTrack && !file) || !title || !artist || saving} className="flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-black shadow-lg transition hover:scale-[1.02] hover:bg-white/90 active:scale-95 hover:brightness-110 disabled:opacity-40">
              {editingTrack ? <><Check size={14} /> {saving ? "Saving..." : "Save changes"}</> : <><Upload size={14} /> {saving ? "Publishing..." : "Upload"}</>}
            </button>
          </div>
        </div>

        {audioPreviewUrl && <audio ref={previewAudio} src={audioPreviewUrl} onEnded={() => setPreviewPlaying(false)} />}
      </form>
    </div>
  );
}
