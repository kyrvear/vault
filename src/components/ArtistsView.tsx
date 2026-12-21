"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Play } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

type ArtistProfile = {
  id?: string;
  username: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  verified?: boolean;
};

export default function ArtistsView() {
  const { tracks, setSelectedArtist, play, currentUserId, followingIds, refreshFollowing } = usePlayer();
  const [profiles, setProfiles] = useState<ArtistProfile[]>([]);

  useEffect(() => {
    supabase.from("profiles").select("id, username, avatar_url, banner_url, verified").then(({ data }) => {
      if (data) setProfiles(data);
    });
  }, []);

  const artistMap = new Map<string, { name: string; count: number; plays: number; hue: number; topTrackId?: string }>();
  for (const t of tracks) {
    const names = t.artist.split(",").map((s) => s.trim()).filter(Boolean);
    for (const name of names) {
      const key = name.toLowerCase();
      const prev = artistMap.get(key) || { name, count: 0, plays: 0, hue: t.hue, topTrackId: t.id };
      artistMap.set(key, {
        name: prev.name,
        count: prev.count + 1,
        plays: prev.plays + (parseInt(t.plays, 10) || 0),
        hue: prev.hue,
        topTrackId: prev.topTrackId || t.id,
      });
    }
  }

  for (const p of profiles) {
    if (!p.username) continue;
    const key = p.username.toLowerCase();
    if (!artistMap.has(key)) {
      artistMap.set(key, { name: p.username, count: 0, plays: 0, hue: 210 });
    }
  }

  const artists = Array.from(artistMap.values()).sort((a, b) => b.plays - a.plays);

  const toggleFollow = async (e: React.MouseEvent, targetId: string) => {
    e.stopPropagation();
    if (!currentUserId || currentUserId === targetId) return;
    const isFollowing = followingIds.has(targetId);
    if (isFollowing) {
      await supabase.from("follows").delete().match({ follower_id: currentUserId, following_id: targetId });
    } else {
      await supabase.from("follows").insert({ follower_id: currentUserId, following_id: targetId });
      await supabase.from("notifications").insert({ user_id: targetId, actor_id: currentUserId, type: "follow" });
    }
    await refreshFollowing();
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-white">Artists on Vault.</h2>
          <p className="text-[11px] text-white/45">Click any creator to explore their world</p>
        </div>
        <span className="text-[11px] text-white/45">{artists.length} artists</span>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
        {artists.map((a) => {
          const prof = profiles.find((p) => p.username?.toLowerCase() === a.name.toLowerCase());
          const glowImg = prof?.banner_url || prof?.avatar_url;
          const isSelf = Boolean(currentUserId && prof?.id === currentUserId);
          const isFollowing = Boolean(prof?.id && followingIds.has(prof.id));

          return (
            <div
              key={a.name}
              onClick={() => setSelectedArtist(a.name)}
              className="group relative flex cursor-pointer flex-col items-center overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-900/50 p-5 text-center shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.12)] backdrop-blur-2xl transition duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-zinc-900/70"
            >
              {/* Subtle Ambient Glow from Artist Artwork */}
              {glowImg ? (
                <img
                  src={glowImg}
                  alt=""
                  className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-20 blur-2xl saturate-200 transition duration-500 group-hover:opacity-35"
                />
              ) : (
                <div
                  className="pointer-events-none absolute inset-0 opacity-20 blur-2xl transition duration-500 group-hover:opacity-35"
                  style={{ backgroundImage: `radial-gradient(circle at 50% 25%, hsl(${a.hue} 80% 50%), transparent 70%)` }}
                />
              )}

              <div className="relative z-10 mb-3">
                {prof?.avatar_url ? (
                  <img
                    src={prof.avatar_url}
                    alt={a.name}
                    className="h-20 w-20 rounded-full object-cover shadow-[0_10px_28px_rgba(0,0,0,0.65)] ring-1 ring-white/15 transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div
                    className="flex h-20 w-20 items-center justify-center rounded-full text-xl font-bold uppercase text-white shadow-lg ring-1 ring-white/15 transition duration-300 group-hover:scale-105"
                    style={{ backgroundImage: `linear-gradient(135deg, hsl(${a.hue} 70% 42%), #18181b)` }}
                  >
                    {a.name[0]}
                  </div>
                )}

                {a.topTrackId && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      play(a.topTrackId!);
                    }}
                    title={`Play ${a.name}`}
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-lg transition duration-200 hover:scale-110 group-hover:opacity-100"
                  >
                    <Play size={13} fill="currentColor" className="ml-0.5" />
                  </button>
                )}
              </div>

              <div className="relative z-10 flex max-w-full items-center gap-1">
                <p className="truncate text-sm font-bold text-white group-hover:text-neon">{a.name}</p>
                {prof?.verified && <BadgeCheck size={14} className="shrink-0 text-neon" />}
              </div>

              <p className="relative z-10 mt-1 text-[11px] text-white/50">
                {a.count} {a.count === 1 ? "track" : "tracks"} • {a.plays} plays
              </p>

              {prof?.id && currentUserId && !isSelf && (
                <button
                  onClick={(e) => toggleFollow(e, prof.id!)}
                  className={`relative z-10 mt-3 rounded-full px-4 py-1 text-[11px] font-semibold backdrop-blur-xl transition active:scale-95 ${
                    isFollowing
                      ? "bg-white/15 text-white"
                      : "bg-white/[0.08] text-white/85 hover:bg-white hover:text-black"
                  }`}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
