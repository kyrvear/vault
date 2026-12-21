"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, BadgeCheck, Pencil, X, Check, Image as ImageIcon, Heart, Pin, Repeat2, Share2, Disc3 } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";
import TrackMenu from "./TrackMenu";
import Equalizer from "./Equalizer";

type ArtistData = {
  id: string;
  username: string;
  bio?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  verified?: boolean;
  pinned_track_id?: string | null;
};

type ReleaseCard = {
  id: string;
  title: string;
  release_type: string;
  cover_url?: string | null;
  hue: number;
  created_at: string;
};

export default function ArtistProfile() {
  const { selectedArtist, setSelectedArtist, setSelectedReleaseId, tracks, play, toggle, current, playing, currentUserId, likedIds, repostedIds, toggleLike, refreshTracks, copyShareLink, refreshFollowing } = usePlayer();
  const [profile, setProfile] = useState<ArtistData | null>(null);
  const [releases, setReleases] = useState<ReleaseCard[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [saving, setSaving] = useState(false);

  const artistTracks = tracks.filter(
    (t) => selectedArtist && t.artist.toLowerCase().includes(selectedArtist.toLowerCase())
  );

  useEffect(() => {
    if (!selectedArtist) return;
    let active = true;

    (async () => {
      const { data: prof } = await supabase
        .from("profiles")
        .select("id, username, bio, avatar_url, banner_url, verified, pinned_track_id")
        .ilike("username", selectedArtist.trim())
        .maybeSingle();

      if (!active) return;
      setProfile(prof || null);

      if (prof) {
        const [{ count }, { data: rels }] = await Promise.all([
          supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", prof.id),
          supabase.from("releases").select("id, title, release_type, cover_url, hue, created_at").eq("user_id", prof.id).order("created_at", { ascending: false }),
        ]);
        if (!active) return;
        setFollowerCount(count || 0);
        setReleases(rels || []);

        if (currentUserId && currentUserId !== prof.id) {
          const { data: fol } = await supabase
            .from("follows")
            .select("follower_id")
            .match({ follower_id: currentUserId, following_id: prof.id })
            .maybeSingle();
          if (active) setIsFollowing(Boolean(fol));
        }
      } else {
        setFollowerCount(0);
        setReleases([]);
        setIsFollowing(false);
      }
    })();

    return () => { active = false; };
  }, [selectedArtist, currentUserId]);

  if (!selectedArtist) return null;

  const isOwnProfile = Boolean(currentUserId && (profile?.id === currentUserId || selectedArtist.trim().toLowerCase() === "kyrve"));
  const totalPlays = artistTracks.reduce((sum, t) => sum + (parseInt(t.plays, 10) || 0), 0);
  const topTracks = [...artistTracks].sort((a, b) => (parseInt(b.plays, 10) || 0) - (parseInt(a.plays, 10) || 0));
  const pinnedTrack = profile?.pinned_track_id
    ? artistTracks.find((t) => t.id === profile.pinned_track_id) || topTracks[0]
    : topTracks[0];
  const latestRelease = releases[0];
  const isPlayingArtist = artistTracks.some((t) => t.id === current?.id) && playing;
  const heroArt = profile?.banner_url || profile?.avatar_url || latestRelease?.cover_url || artistTracks[0]?.coverUrl;

  const handlePlayAll = () => {
    if (topTracks.length === 0) return;
    if (artistTracks.some((t) => t.id === current?.id)) toggle();
    else play(topTracks[0].id, topTracks);
  };

  const toggleFollow = async () => {
    if (!currentUserId || !profile || isOwnProfile) return;
    const nextState = !isFollowing;
    setIsFollowing(nextState);
    setFollowerCount((c) => c + (nextState ? 1 : -1));
    if (nextState) {
      await supabase.from("follows").insert({ follower_id: currentUserId, following_id: profile.id });
      await supabase.from("notifications").insert({ user_id: profile.id, actor_id: currentUserId, type: "follow" });
      await refreshFollowing();
    } else {
      await supabase.from("follows").delete().match({ follower_id: currentUserId, following_id: profile.id });
      await refreshFollowing();
    }
  };

  const togglePinTrack = async (trackId: string) => {
    if (!isOwnProfile || !profile) return;
    const nextPin = profile.pinned_track_id === trackId ? null : trackId;
    setProfile({ ...profile, pinned_track_id: nextPin });
    await supabase.from("profiles").update({ pinned_track_id: nextPin }).eq("id", profile.id);
  };
  const openEdit = () => {
    if (!profile) return;
    setUsername(profile.username || selectedArtist);
    setBio(profile.bio || "");
    setAvatarFile(null);
    setBannerFile(null);
    setAvatarPreview(profile.avatar_url || "");
    setBannerPreview(profile.banner_url || "");
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !currentUserId) return;
    setSaving(true);
    try {
      let avatarUrl = profile.avatar_url || null;
      let bannerUrl = profile.banner_url || null;

      if (avatarFile) {
        const path = `${currentUserId}/avatar_${Date.now()}_${avatarFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, avatarFile);
        if (!error) avatarUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }

      if (bannerFile) {
        const path = `${currentUserId}/banner_${Date.now()}_${bannerFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, bannerFile);
        if (!error) bannerUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }

      const cleanName = username.trim() || profile.username;
      await supabase.from("profiles").update({
        username: cleanName,
        bio: bio.trim(),
        avatar_url: avatarUrl,
        banner_url: bannerUrl,
      }).eq("id", currentUserId);

      if (cleanName !== profile.username) {
        await supabase.from("tracks").update({ artist: cleanName }).eq("user_id", currentUserId);
        await refreshTracks();
      }

      setProfile({ ...profile, username: cleanName, bio: bio.trim(), avatar_url: avatarUrl, banner_url: bannerUrl });
      setSelectedArtist(cleanName);
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const displayName = profile?.username || selectedArtist;

  return (
    <section className="relative min-w-0 space-y-8">
      {/* Immersive Blurred Artist Hero (Apple Music Web Style) */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60 px-6 pb-8 pt-5 shadow-[0_20px_60px_rgba(0,0,0,0.6),inset_0_1px_0_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
        {heroArt ? (
          <img
            src={heroArt}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-40 blur-3xl saturate-200"
          />
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-sky-500/20 via-zinc-900 to-zinc-950" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-zinc-950/55 to-zinc-950/90" />

        {/* Top Row: Back + Glass Share / Edit */}
        <div className="relative z-10 flex items-center justify-between">
          <button
            onClick={() => setSelectedArtist(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-xl transition hover:bg-white/15 active:scale-95"
          >
            <ArrowLeft size={14} /> Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => copyShareLink({ artist: displayName })}
              title="Share artist profile"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/85 backdrop-blur-xl transition hover:border-neon hover:text-neon active:scale-95"
            >
              <Share2 size={14} />
            </button>
            {isOwnProfile && (
              <button
                onClick={openEdit}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xl transition hover:border-white/35 hover:bg-white/15 active:scale-95"
              >
                <Pencil size={12} /> Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Centered Artist Avatar, Name, Bio & Play Controls */}
        <div className="relative z-10 mt-4 flex flex-col items-center text-center">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-28 w-28 rounded-full object-cover shadow-[0_16px_40px_rgba(0,0,0,0.75)] ring-2 ring-white/20 sm:h-32 sm:w-32"
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white/10 text-4xl font-bold uppercase text-white shadow-2xl ring-2 ring-white/15 sm:h-32 sm:w-32">
              {displayName[0]}
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">{displayName}</h1>
            {profile?.verified && <BadgeCheck size={24} className="shrink-0 text-neon" />}
          </div>

          {profile?.bio && (
            <p className="mt-2 max-w-md text-xs leading-relaxed text-white/70 sm:text-sm">{profile.bio}</p>
          )}

          <p className="mt-2 text-xs font-medium text-white/50">
            {followerCount} {followerCount === 1 ? "Follower" : "Followers"} • {artistTracks.length} {artistTracks.length === 1 ? "Track" : "Tracks"} • {totalPlays} Total Plays
          </p>

          <div className="mt-5 flex items-center justify-center gap-3">
            {topTracks.length > 0 && (
              <button
                onClick={handlePlayAll}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-[0_8px_24px_rgba(255,255,255,0.25)] transition hover:scale-105 active:scale-95"
                title={isPlayingArtist ? "Pause" : "Play Artist"}
              >
                {isPlayingArtist ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
              </button>
            )}

            {!isOwnProfile && profile && currentUserId && (
              <button
                onClick={toggleFollow}
                className={`rounded-full border px-5 py-2.5 text-xs font-semibold backdrop-blur-xl transition active:scale-95 ${
                  isFollowing
                    ? "border-white/20 bg-white/15 text-white"
                    : "border-neon/50 bg-neon/20 text-neon hover:bg-neon/30"
                }`}
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
            )}
          </div>
        </div>
      </div>
      {/* 2-Column Latest Release + Top Songs Grid (Apple Music Web Layout) */}
      {(latestRelease || pinnedTrack || topTracks.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Left Column: Latest Release (or Pinned Spotlight) */}
          {(latestRelease || pinnedTrack) && (
            <div>
              <h2 className="mb-3 text-sm font-bold tracking-tight text-white">
                {latestRelease ? "Latest Release" : "Spotlight"}
              </h2>
              {latestRelease ? (
                <div
                  onClick={() => setSelectedReleaseId(latestRelease.id)}
                  className="group cursor-pointer rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.06]"
                >
                  <Cover
                    hue={latestRelease.hue}
                    coverUrl={latestRelease.cover_url || undefined}
                    className="aspect-square w-full rounded-xl shadow-lg transition duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neon">
                        {latestRelease.release_type}
                      </span>
                      <p className="truncate text-sm font-bold text-white group-hover:text-neon">
                        {latestRelease.title}
                      </p>
                      <p className="text-[11px] text-white/45">
                        {new Date(latestRelease.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : pinnedTrack ? (
                <div
                  onClick={() => play(pinnedTrack.id, topTracks)}
                  className="group cursor-pointer rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.06]"
                >
                  <Cover
                    hue={pinnedTrack.hue}
                    coverUrl={pinnedTrack.coverUrl}
                    className="aspect-square w-full rounded-xl shadow-lg transition duration-300 group-hover:scale-[1.02]"
                  />
                  <p className="mt-3 truncate text-sm font-bold text-white group-hover:text-neon">{pinnedTrack.title}</p>
                  <p className="text-[11px] text-white/45">{pinnedTrack.genre} • {pinnedTrack.plays} plays</p>
                </div>
              ) : null}
            </div>
          )}

          {/* Right Column: Top Songs 2-Column Grid */}
          {topTracks.length > 0 && (
            <div className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-tight text-white">Top Songs</h2>
                <span className="text-[11px] text-white/45">{topTracks.length} total</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {topTracks.slice(0, 6).map((t) => {
                  const on = current?.id === t.id;
                  const isPinned = profile?.pinned_track_id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => play(t.id, topTracks)}
                      className={`group flex cursor-pointer items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 transition hover:border-white/[0.08] hover:bg-white/[0.05] ${
                        on ? "border-white/[0.08] bg-white/[0.06]" : ""
                      }`}
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                        <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-full w-full" />
                        <div className={`absolute inset-0 flex items-center justify-center bg-black/45 transition ${on && playing ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                          {on && playing ? <Equalizer /> : <Play size={14} fill="currentColor" className="text-white" />}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className={`truncate text-xs font-semibold ${on ? "text-neon" : "text-white"}`}>{t.title}</p>
                          {isPinned && <Pin size={10} className="shrink-0 text-neon" />}
                        </div>
                        <p className="truncate text-[11px] text-white/45">{t.album || "Single"} • {t.plays} plays</p>
                      </div>

                      <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 text-white/40">
                        <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "hover:text-neon"}>
                          <Heart size={13} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                        </button>
                        <TrackMenu track={t} isOwner={isOwnProfile} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Albums & EPs Row */}
      {releases.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-bold tracking-tight text-white">Albums &amp; EPs</h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {releases.map((rel) => (
              <button
                key={rel.id}
                onClick={() => setSelectedReleaseId(rel.id)}
                className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 text-left backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.06]"
              >
                <Cover hue={rel.hue} coverUrl={rel.cover_url || undefined} className="aspect-square w-full rounded-xl shadow-md transition duration-300 group-hover:scale-[1.02]" />
                <p className="mt-2.5 truncate text-xs font-semibold text-white group-hover:text-neon">{rel.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/45">
                  <Disc3 size={10} /> {rel.release_type} • {new Date(rel.created_at).getFullYear()}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Full Discography Tracklist */}
      <div>
        <h2 className="mb-3 text-sm font-bold tracking-tight text-white">All Tracks by {displayName}</h2>
        {artistTracks.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.07] bg-card/60 p-8 text-center text-xs text-white/45">
            No uploaded tracks yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-card/60 backdrop-blur-xl">
            {artistTracks.map((t, i) => {
              const on = current?.id === t.id;
              const isPinned = profile?.pinned_track_id === t.id;
              const isRepost = !t.artist.toLowerCase().includes(displayName.toLowerCase()) && repostedIds.has(t.id);
              return (
                <div
                  key={t.id}
                  onDoubleClick={() => play(t.id, artistTracks)}
                  className={`group grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 border-b border-white/[0.04] px-4 py-3 last:border-b-0 transition hover:bg-white/[0.05] sm:grid-cols-[1.5rem_1fr_4.5rem_3rem_auto] sm:gap-4 ${
                    on ? "bg-white/[0.06]" : ""
                  }`}
                >
                  <button onClick={() => play(t.id, artistTracks)} className="flex h-6 items-center justify-center text-xs text-white/45">
                    <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                    <span className="hidden text-neon group-hover:block">
                      {on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                    </span>
                  </button>

                  <div className="flex min-w-0 items-center gap-3">
                    <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className={`truncate text-[13px] font-semibold ${on ? "text-neon" : "text-white"}`}>{t.title}</p>
                        {isPinned && <span className="rounded bg-neon/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-neon">Pinned</span>}
                        {isRepost && <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-white/60"><Repeat2 size={9} /> Repost</span>}
                      </div>
                      <p className="truncate text-[11px] text-white/45">{t.album || "Single"} • {t.genre}</p>
                    </div>
                  </div>

                  <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.plays} plays</span>
                  <span className="hidden text-[11px] tabular-nums text-white/45 sm:block">{t.duration}</span>

                  <div className="flex items-center gap-2 text-white/40">
                    {isOwnProfile && (
                      <button
                        onClick={() => togglePinTrack(t.id)}
                        title={isPinned ? "Unpin track" : "Pin to Spotlight"}
                        className={isPinned ? "text-neon" : "opacity-0 transition group-hover:opacity-100 hover:text-neon"}
                      >
                        <Pin size={13} />
                      </button>
                    )}
                    <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "hover:text-neon"}>
                      <Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                    </button>
                    <TrackMenu track={t} isOwner={isOwnProfile} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSaveProfile} className="w-full max-w-md rounded-2xl border border-white/15 bg-zinc-950 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold">Edit Artist Profile</h2>
              <button type="button" onClick={() => setEditOpen(false)} className="text-white/50 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] text-white/60">Artist Name</label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-white/60">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell listeners about your sound..."
                  className="w-full rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/20 bg-card px-3 py-2.5 text-xs hover:border-neon">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="" className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <ImageIcon size={15} className="text-neon" />
                  )}
                  <span className="truncate text-white/75">{avatarFile ? avatarFile.name : "Avatar Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setAvatarFile(f);
                      if (f) setAvatarPreview(URL.createObjectURL(f));
                    }}
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/20 bg-card px-3 py-2.5 text-xs hover:border-neon">
                  {bannerPreview ? (
                    <img src={bannerPreview} alt="" className="h-7 w-10 rounded object-cover" />
                  ) : (
                    <ImageIcon size={15} className="text-neon" />
                  )}
                  <span className="truncate text-white/75">{bannerFile ? bannerFile.name : "Banner Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setBannerFile(f);
                      if (f) setBannerPreview(URL.createObjectURL(f));
                    }}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-xs font-bold text-black hover:bg-white/90 disabled:opacity-50"
              >
                <Check size={14} /> {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
