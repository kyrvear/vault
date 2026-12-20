"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Music2, ArrowRight } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";

type ArtistCard = { id: string; name: string; verified: boolean; trackCount: number; totalPlays: number; coverUrl?: string };

export default function ArtistsGrid() {
  const { tracks, search, setSelectedArtist } = usePlayer();
  const [profiles, setProfiles] = useState<{ id: string; username: string; avatar_url?: string | null; verified?: boolean }[]>([]);

  useEffect(() => {
    supabase.from("profiles").select("id, username, avatar_url, verified").then(({ data }) => {
      if (data) setProfiles(data);
    });
  }, []);

  const map = new Map<string, ArtistCard>();
  for (const p of profiles) {
    const name = p.username || "Artist";
    map.set(name.toLowerCase(), { id: p.id, name, verified: Boolean(p.verified), trackCount: 0, totalPlays: 0, coverUrl: p.avatar_url || undefined });
  }
  for (const t of tracks) {
    for (const rawName of t.artist.split(",").map((a) => a.trim()).filter(Boolean)) {
      const key = rawName.toLowerCase();
      const existing = map.get(key);
      const plays = parseInt(t.plays, 10) || 0;
      if (existing) {
        existing.trackCount += 1;
        existing.totalPlays += plays;
        if (!existing.coverUrl && t.coverUrl) existing.coverUrl = t.coverUrl;
      } else {
        map.set(key, { id: key, name: rawName, verified: false, trackCount: 1, totalPlays: plays, coverUrl: t.coverUrl });
      }
    }
  }

  const artists = Array.from(map.values()).filter((a) => a.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Artists on Vault.</h2>
          <p className="text-xs text-white/45">Click any artist to view their profile</p>
        </div>
        <span className="text-xs text-white/45">{artists.length} artists</span>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {artists.map((a, idx) => (
          <button key={a.id} onClick={() => setSelectedArtist(a.name)} className="group flex flex-col items-center rounded-2xl border border-white/5 bg-card p-5 text-center transition hover:border-neon/40 hover:bg-white/[0.04]">
            {a.coverUrl ? (
              <img src={a.coverUrl} alt={a.name} className="h-20 w-20 rounded-full object-cover ring-2 ring-white/15 group-hover:ring-neon" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-extrabold uppercase ring-2 ring-white/15 group-hover:ring-neon" style={{ backgroundImage: `linear-gradient(135deg,hsl(${(idx * 75 + 260) % 360} 80% 55%),hsl(${(idx * 75 + 310) % 360} 70% 30%))` }}>
                {a.name[0]}
              </div>
            )}
            <div className="mt-3.5 flex max-w-full items-center justify-center gap-1">
              <p className="truncate text-sm font-bold group-hover:text-neon">{a.name}</p>
              {a.verified && <BadgeCheck size={14} className="shrink-0 text-sky-400" />}
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-white/45">
              <Music2 size={11} className="text-neon" /> {a.trackCount} {a.trackCount === 1 ? "track" : "tracks"} • {a.totalPlays} plays
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-neon opacity-0 transition group-hover:opacity-100">
              View profile <ArrowRight size={11} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
