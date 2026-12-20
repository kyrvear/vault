"use client";
import { useEffect, useState } from "react";
import { Upload, BadgeCheck } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

type Profile = { id: string; username: string; avatar_url?: string | null; verified?: boolean };

export default function RightPanel() {
  const { setUploadOpen, setReleaseOpen, currentUserId, setSelectedArtist, selectedArtist } = usePlayer();
  const [creators, setCreators] = useState<Profile[]>([]);
  const [following, setFollowing] = useState<Set<string>>(new Set());

  useEffect(() => {
    supabase.from("profiles").select("id, username, avatar_url, verified").limit(6).then(({ data }) => {
      if (data) setCreators(data);
    });
  }, [selectedArtist]);

  useEffect(() => {
    if (!currentUserId) { setFollowing(new Set()); return; }
    supabase.from("follows").select("following_id").eq("follower_id", currentUserId).then(({ data }) => {
      if (data) setFollowing(new Set(data.map((r) => r.following_id)));
    });
  }, [currentUserId]);

  const toggle = async (targetId: string) => {
    if (!currentUserId || targetId === currentUserId) return;
    const isFollowing = following.has(targetId);
    setFollowing((s) => { const n = new Set(s); isFollowing ? n.delete(targetId) : n.add(targetId); return n; });
    if (isFollowing) await supabase.from("follows").delete().match({ follower_id: currentUserId, following_id: targetId });
    else await supabase.from("follows").insert({ follower_id: currentUserId, following_id: targetId });
  };

  return (
    <aside className="flex flex-col gap-5">
      <div className="rounded-2xl border border-white/5 bg-card p-4">
        <h3 className="mb-4 text-sm font-bold">Creators on Vault.</h3>
        {creators.length === 0 ? (
          <p className="text-xs text-white/45">No creators yet.</p>
        ) : (
          <ul className="space-y-3.5">
            {creators.map((c, idx) => {
              const on = following.has(c.id);
              const isMe = c.id === currentUserId;
              return (
                <li key={c.id} className="flex items-center gap-2.5">
                  <button onClick={() => setSelectedArtist(c.username)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:text-neon">
                    {c.avatar_url ? (
                      <img src={c.avatar_url} alt={c.username} className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/15" />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase ring-1 ring-white/15" style={{ backgroundImage: `linear-gradient(135deg,hsl(${(idx * 75 + 260) % 360} 80% 55%),hsl(${(idx * 75 + 310) % 360} 70% 30%))` }}>
                        {(c.username || "U")[0]}
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 items-center gap-1">
                      <p className="truncate text-xs font-medium">{c.username || "Artist"}</p>
                      {c.verified && <BadgeCheck size={13} className="shrink-0 text-sky-400" />}
                    </div>
                  </button>
                  {isMe ? (
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] text-white/40">You</span>
                  ) : (
                    <button onClick={() => toggle(c.id)} className={`rounded-full border px-3 py-1 text-[10px] font-semibold transition ${on ? "border-neon/50 text-neon" : "border-white/15 bg-white/5 text-white/80 hover:border-neon hover:text-neon"}`}>
                      {on ? "Following" : "Follow"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-neon via-sky-500 to-blue-700 p-4 text-black shadow-[0_0_40px_rgba(56,189,248,0.25)]">
        <span className="rounded-full bg-black/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">Creators</span>
        <h3 className="mt-2 text-lg font-extrabold leading-tight">Drop Your Track on Vault.</h3>
        <p className="mt-1 text-[11px] text-black/75">Upload WAV or MP3 files, set your cover art, and stream instantly.</p>
        <button onClick={() => setUploadOpen(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-black py-2 text-xs font-bold text-white hover:bg-black/85">
          <Upload size={13} /> Upload Track
        </button>
        <button onClick={() => setReleaseOpen(true)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-black/25 bg-black/15 py-2 text-xs font-bold text-black hover:bg-black/25">
          + Create EP / Album
        </button>
      </div>
    </aside>
  );
}
