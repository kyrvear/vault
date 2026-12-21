"use client";
import { useEffect, useState } from "react";
import { Upload, BadgeCheck, Disc3 } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

type Profile = { id: string; username: string; avatar_url?: string | null; verified?: boolean };

export default function RightPanel() {
  const { setUploadOpen, setReleaseOpen, currentUserId, setSelectedArtist, selectedArtist, selectedReleaseId, selectedPlaylistId, activeTab, followingIds, refreshFollowing } = usePlayer();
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
    if (isFollowing) { await supabase.from("follows").delete().match({ follower_id: currentUserId, following_id: targetId }); await refreshFollowing(); }
    else await supabase.from("follows").insert({ follower_id: currentUserId, following_id: targetId });
      await supabase.from("notifications").insert({ user_id: targetId, actor_id: currentUserId, type: "follow" });
      await refreshFollowing();
  };

  const isSecondary = Boolean(selectedArtist || selectedReleaseId || selectedPlaylistId || activeTab === "Liked" || activeTab === "Artists");
  return (
    <aside className={`${isSecondary ? "hidden xl:flex" : "flex"} flex-col gap-5`}>
      <div className="rounded-2xl border border-white/[0.07] bg-card p-4">
        <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-white/50">Creators on Vault.</h3>
        {creators.length === 0 ? (
          <p className="text-xs text-white/40">No creators yet.</p>
        ) : (
          <ul className="space-y-3">
            {creators.map((c, idx) => {
              const on = following.has(c.id);
              const isMe = c.id === currentUserId;
              return (
                <li key={c.id} className="flex items-center gap-2.5">
                  <button onClick={() => setSelectedArtist(c.username)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:text-white">
                    {c.avatar_url ? (
                      <img src={c.avatar_url} alt={c.username} className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/10" />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase text-white/80">
                        {(c.username || "U")[0]}
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 items-center gap-1">
                      <p className="truncate text-xs font-medium text-white/90">{c.username || "Artist"}</p>
                      {c.verified && <BadgeCheck size={13} className="shrink-0 text-neon" />}
                    </div>
                  </button>
                  {isMe ? (
                    <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/35">You</span>
                  ) : (
                    <button
                      onClick={() => toggle(c.id)}
                      className={`rounded-full border px-3 py-1 text-[10px] font-medium transition ${
                        on
                          ? "border-white/15 bg-white/[0.06] text-white"
                          : "border-white/10 text-white/65 hover:border-white/30 hover:text-white"
                      }`}
                    >
                      {on ? "Following" : "Follow"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-card p-4">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Creator Studio</p>
        <h3 className="mt-1.5 text-sm font-semibold tracking-tight text-white">Publish your next release</h3>
        <p className="mt-1 text-[11px] leading-relaxed text-white/45">
          Upload high-quality WAV/MP3 tracks or sequence a full EP or album.
        </p>
        <div className="mt-4 space-y-2">
          <button
            onClick={() => setUploadOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2 text-xs font-semibold text-black transition hover:bg-white/90"
          >
            <Upload size={13} /> Upload Track
          </button>
          <button
            onClick={() => setReleaseOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-2 text-xs font-medium text-white/80 transition hover:border-white/25 hover:text-white"
          >
            <Disc3 size={13} /> Create EP / Album
          </button>
        </div>
      </div>
    </aside>
  );
}
