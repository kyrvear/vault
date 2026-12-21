"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Play, Pause, Heart, Clock } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";
import Equalizer from "./Equalizer";
import TrackMenu from "./TrackMenu";

type ProfileItem = { id: string; username: string; avatar_url?: string | null; verified?: boolean };
type ReleaseItem = { id: string; title: string; artist: string; release_type: string; cover_url?: string | null; hue: number };

export default function SearchResults() {
  const { search, setSearch, tracks, play, current, playing, likedIds, toggleLike, currentUserId, setSelectedArtist, setSelectedReleaseId } = usePlayer();
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [releases, setReleases] = useState<ReleaseItem[]>([]);

  useEffect(() => {
    supabase.from("profiles").select("id, username, avatar_url, verified").then(({ data }) => {
      if (data) setProfiles(data);
    });
    supabase.from("releases").select("*").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setReleases(data);
    });
  }, []);

  const q = search.trim().toLowerCase();

  const matchingArtists = profiles.filter((p) => (p.username || "").toLowerCase().includes(q));
  const matchingReleases = releases.filter(
    (r) => r.title.toLowerCase().includes(q) || r.artist.toLowerCase().includes(q)
  );
  const matchingTracks = tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      (t.genre || "").toLowerCase().includes(q) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
  );

  const openArtist = (name: string) => {
    setSearch("");
    setSelectedArtist(name);
  };

  const openRelease = (id: string) => {
    setSearch("");
    setSelectedReleaseId(id);
  };

  return (
    <section className="min-w-0 space-y-7">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">Results for &ldquo;{search}&rdquo;</h1>
        <button onClick={() => setSearch("")} className="text-xs font-semibold text-neon hover:underline">
          Clear search
        </button>
      </div>

      {/* Matching Artists */}
      {matchingArtists.length > 0 && (
        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/50">Artists</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {matchingArtists.map((a, idx) => (
              <button
                key={a.id}
                onClick={() => openArtist(a.username)}
                className="group flex flex-col items-center rounded-2xl border border-white/5 bg-card p-4 text-center transition hover:border-neon/40"
              >
                {a.avatar_url ? (
                  <img src={a.avatar_url} alt={a.username} className="h-16 w-16 rounded-full object-cover ring-2 ring-white/15 group-hover:ring-neon" />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-extrabold uppercase ring-2 ring-white/15"
                    style={{ backgroundImage: `linear-gradient(135deg,hsl(${(idx * 75 + 260) % 360} 80% 55%),hsl(${(idx * 75 + 310) % 360} 70% 30%))` }}
                  >
                    {(a.username || "U")[0]}
                  </div>
                )}
                <div className="mt-2.5 flex items-center gap-1">
                  <p className="truncate text-xs font-bold group-hover:text-neon">{a.username}</p>
                  {a.verified && <BadgeCheck size={13} className="text-sky-400" />}
                </div>
                <span className="mt-0.5 text-[10px] text-white/45">Artist</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Matching EPs & Albums */}
      {matchingReleases.length > 0 && (
        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/50">EPs &amp; Albums</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {matchingReleases.map((rel) => {
              const relTracks = tracks.filter((t) => t.releaseId === rel.id);
              return (
                <div
                  key={rel.id}
                  onClick={() => openRelease(rel.id)}
                  className="group cursor-pointer rounded-xl border border-white/5 bg-card p-2.5 transition hover:border-neon/40"
                >
                  <div className="relative">
                    <Cover hue={rel.hue} coverUrl={rel.cover_url || undefined} className="aspect-square w-full rounded-lg" />
                    {relTracks.length > 0 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); play(relTracks[0].id, relTracks); }}
                        className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-neon text-black opacity-0 shadow-lg transition group-hover:opacity-100"
                      >
                        <Play size={13} fill="currentColor" className="ml-0.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1.5">
                    <p className="truncate text-xs font-bold group-hover:text-neon">{rel.title}</p>
                    <span className="rounded bg-neon/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-neon">{rel.release_type}</span>
                  </div>
                  <p className="truncate text-[11px] text-white/45">{rel.artist}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Matching Songs */}
      <div>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white/50">Songs ({matchingTracks.length})</h2>
        {matchingTracks.length === 0 ? (
          <div className="rounded-xl border border-white/5 bg-card p-6 text-center text-xs text-white/45">
            No songs matched &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="rounded-xl border border-white/5 bg-card/60">
            {matchingTracks.map((t, i) => {
              const on = current?.id === t.id;
              const isOwner = Boolean(currentUserId && t.userId === currentUserId);
              return (
                <div key={t.id} onDoubleClick={() => play(t.id)} className={`group grid grid-cols-[1.5rem_1fr_auto] sm:grid-cols-[1.5rem_1fr_4.5rem_1rem_3rem_auto] items-center gap-4 px-4 py-2.5 transition hover:bg-white/5 ${on ? "bg-white/5" : ""}`}>
                  <button onClick={() => play(t.id)} className="flex h-6 items-center justify-center text-xs text-white/50">
                    <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                    <span className="hidden text-neon group-hover:block">{on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span>
                  </button>
                  <div className="flex min-w-0 items-center gap-3">
                    <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                    <div className="min-w-0">
                      <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                      <button onClick={() => openArtist(t.artist.split(",")[0].trim())} className="truncate text-[11px] text-white/45 hover:text-white hover:underline">
                        {t.artist}
                      </button>
                    </div>
                  </div>
                  <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.plays}</span>
                  <Clock size={13} className="hidden text-white/35 sm:block" />
                  <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.duration}</span>
                  <div className="flex items-center gap-2 text-white/40">
                    <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "hover:text-neon"}>
                      <Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                    </button>
                    <TrackMenu track={t} isOwner={isOwner} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
