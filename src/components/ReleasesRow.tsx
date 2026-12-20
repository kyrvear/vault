"use client";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";

type ReleaseItem = {
  id: string;
  title: string;
  artist: string;
  release_type: string;
  cover_url?: string | null;
  hue: number;
};

export default function ReleasesRow() {
  const { tracks, play, setSelectedReleaseId, setSelectedArtist, search } = usePlayer();
  const [releases, setReleases] = useState<ReleaseItem[]>([]);

  useEffect(() => {
    supabase
      .from("releases")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (data) setReleases(data);
      });
  }, [tracks]);

  const filtered = releases.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.artist.toLowerCase().includes(search.toLowerCase())
  );

  if (filtered.length === 0) return null;

  return (
    <section className="mb-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold">EPs & Albums</h2>
        <span className="text-[11px] text-white/45">{filtered.length} releases</span>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {filtered.map((rel) => {
          const relTracks = tracks
            .filter((t) => t.releaseId === rel.id)
            .sort((a, b) => (a.trackNumber || 1) - (b.trackNumber || 1));

          return (
            <div
              key={rel.id}
              onClick={() => setSelectedReleaseId(rel.id)}
              className="group cursor-pointer rounded-xl border border-white/5 bg-card p-2.5 transition hover:border-neon/40"
            >
              <div className="relative">
                <Cover hue={rel.hue} coverUrl={rel.cover_url || undefined} className="aspect-square w-full rounded-lg" />
                {relTracks.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      play(relTracks[0].id, relTracks);
                    }}
                    className="absolute bottom-2 right-2 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-neon text-black opacity-0 shadow-[0_0_18px_rgba(56,189,248,0.6)] transition group-hover:translate-y-0 group-hover:opacity-100"
                  >
                    <Play size={14} fill="currentColor" className="ml-0.5" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-semibold group-hover:text-neon">{rel.title}</p>
                <span className="shrink-0 rounded bg-neon/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-neon">
                  {rel.release_type}
                </span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedArtist(rel.artist);
                }}
                className="mt-0.5 block truncate text-[11px] text-white/45 hover:text-white hover:underline"
              >
                {rel.artist} • {relTracks.length} {relTracks.length === 1 ? "track" : "tracks"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
