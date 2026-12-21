"use client";
import { Play, Pause, Heart, Clock, Lock } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import Cover from "./Cover";
import Equalizer from "./Equalizer";
import TrackMenu from "./TrackMenu";

export default function PopularList() {
  const { tracks, play, current, playing, search, activeTab, currentUserId, likedIds, followingIds, toggleLike, setSelectedArtist } = usePlayer();

  const filtered = tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.artist.toLowerCase().includes(search.toLowerCase())
  );

  let list = filtered;
  if (activeTab === "Following") {
    list = filtered.filter((t) => t.userId && followingIds.has(t.userId));
  } else if (activeTab === "Popular" || activeTab === "Trends" || activeTab === "Trending") {
    list = [...filtered].sort((a, b) => (parseInt(b.plays, 10) || 0) - (parseInt(a.plays, 10) || 0));
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold">{search ? `Results for "${search}"` : activeTab}</h2>
        <span className="text-[11px] text-white/45">{list.length} tracks</span>
      </div>

      {activeTab === "Following" && list.length === 0 ? (
        <div className="rounded-xl border border-white/5 bg-card p-8 text-center text-xs text-white/45">
          {currentUserId
            ? "No tracks from artists you follow yet. Follow creators on the right to fill your feed."
            : "Sign in and follow artists to see their releases here."}
        </div>
      ) : (
        <div className="rounded-xl border border-white/5 bg-card/60">
          {list.map((t, i) => {
            const on = current?.id === t.id;
            const isOwner = Boolean(currentUserId && t.userId === currentUserId);
            return (
              <div
                key={t.id}
                onDoubleClick={() => play(t.id)}
                className={`group grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 transition hover:bg-white/5 sm:grid-cols-[1.5rem_1fr_4.5rem_1rem_3rem_auto] sm:gap-4 ${
                  on ? "bg-white/5" : ""
                }`}
              >
                <button onClick={() => play(t.id)} className="flex h-6 items-center justify-center text-xs text-white/50">
                  <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                  <span className="hidden text-neon group-hover:block">
                    {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                  </span>
                </button>

                <div className="flex min-w-0 items-center gap-3">
                  <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                      {t.isPublic === false && <Lock size={11} className="shrink-0 text-amber-400" />}
                    </div>
                    <button
                      onClick={() => setSelectedArtist(t.artist.split(",")[0].trim())}
                      className="truncate text-[11px] text-white/45 hover:text-white hover:underline"
                    >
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
    </section>
  );
}
