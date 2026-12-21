"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, Pencil, Play, Pause, ArrowLeft, Image as ImageIcon, X, Check, Heart, Pin, Repeat2, Share2 } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import Cover from "./Cover";
import Equalizer from "./Equalizer";
import TrackMenu from "./TrackMenu";

type ProfileData = {
  id: string;
  username: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  bio?: string | null;
  verified?: boolean;
  spotlight_track_id?: string | null;
};

export default function ArtistProfile() {
  const { selectedArtist, setSelectedArtist, setSelectedReleaseId, tracks, play, current, playing, currentUserId, likedIds, repostedIds, toggleLike, refreshTracks, copyShareLink, refreshFollowing, } = usePlayer();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [followersCount, setFollowersCount] = useState(0);
  const [releases, setReleases] = useState<{ id: string; title: string; release_type: string; cover_url?: string | null; hue: number }[]>([]);
  const [repostedTrackIds, setRepostedTrackIds] = useState<string[]>([]);
  const [catalogLikes, setCatalogLikes] = useState(0);
  const [catalogReposts, setCatalogReposts] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedArtist) return;
    supabase.from("releases").select("*").ilike("artist", selectedArtist).order("created_at", { ascending: false }).then(({ data: rels }) => { if (rels) setReleases(rels); });
    supabase.from("profiles").select("*").ilike("username", selectedArtist).maybeSingle().then(({ data }) => {
      if (data) {
        setProfile(data);
        supabase.from("reposts").select("track_id").eq("user_id", data.id).order("created_at", { ascending: false }).then(({ data: reps }) => { if (reps) setRepostedTrackIds(reps.map((r) => r.track_id)); });
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", data.id).then(({ count }) => {
          setFollowersCount(count || 0);
        });
        if (currentUserId && data.id !== currentUserId) {
          supabase.from("follows").select("*").match({ follower_id: currentUserId, following_id: data.id }).maybeSingle().then(({ data: f }) => {
            setIsFollowing(Boolean(f));
          });
        }
      } else {
        setProfile({ id: "", username: selectedArtist, verified: false });
      }
    });
  }, [selectedArtist, currentUserId]);

  const artistTracks = selectedArtist ? tracks.filter((t) => t.artist.toLowerCase().split(",").map((s) => s.trim()).includes(selectedArtist.toLowerCase())) : [];

  useEffect(() => {
    const ids = artistTracks.map((t) => t.id);
    if (ids.length === 0) { setCatalogLikes(0); setCatalogReposts(0); return; }
    supabase.from("likes").select("*", { count: "exact", head: true }).in("track_id", ids).then(({ count }) => setCatalogLikes(count || 0));
    supabase.from("reposts").select("*", { count: "exact", head: true }).in("track_id", ids).then(({ count }) => setCatalogReposts(count || 0));
  }, [artistTracks.length, likedIds.size, repostedIds.size]);

  if (!selectedArtist) return null;


  const totalPlays = artistTracks.reduce((sum, t) => sum + (parseInt(t.plays, 10) || 0), 0);
  const topTrack = [...artistTracks].sort((x, y) => (parseInt(y.plays, 10) || 0) - (parseInt(x.plays, 10) || 0))[0] || null;
  const isOwner = Boolean(currentUserId && profile?.id === currentUserId);
  const spotlightTrack = artistTracks.find((t) => t.id === profile?.spotlight_track_id) || null;
  const repostedTracks = repostedTrackIds.map((id) => tracks.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  const togglePin = async (trackId: string) => {
    if (!isOwner || !currentUserId) return;
    const nextId = profile?.spotlight_track_id === trackId ? null : trackId;
    setProfile((prev) => (prev ? { ...prev, spotlight_track_id: nextId } : prev));
    await supabase.from("profiles").update({ spotlight_track_id: nextId }).eq("id", currentUserId);
  };

  const openEdit = () => {
    setEditName(profile?.username || selectedArtist);
    setEditBio(profile?.bio || "");
    setAvatarFile(null); setBannerFile(null);
    setAvatarPreview(profile?.avatar_url || ""); setBannerPreview(profile?.banner_url || "");
    setEditOpen(true);
  };

  const toggleFollow = async () => {
    if (!currentUserId || !profile?.id || isOwner) return;
    if (isFollowing) {
      setIsFollowing(false); setFollowersCount((c) => Math.max(0, c - 1));
      await supabase.from("follows").delete().match({ follower_id: currentUserId, following_id: profile.id });
    } else {
      setIsFollowing(true); setFollowersCount((c) => c + 1);
      await supabase.from("follows").insert({ follower_id: currentUserId, following_id: profile.id });
      await supabase.from("notifications").insert({ user_id: profile.id, actor_id: currentUserId, type: "follow" });
      await refreshFollowing();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !editName.trim()) return;
    setSaving(true);
    try {
      let avatarUrl = profile?.avatar_url || null;
      if (avatarFile) {
        const path = `${currentUserId}/avatar_${Date.now()}_${avatarFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, avatarFile);
        if (!error) avatarUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }
      let bannerUrl = profile?.banner_url || null;
      if (bannerFile) {
        const path = `${currentUserId}/banner_${Date.now()}_${bannerFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("covers").upload(path, bannerFile);
        if (!error) bannerUrl = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      }
      const newName = editName.trim();
      await supabase.from("profiles").upsert({ id: currentUserId, username: newName, bio: editBio.trim(), avatar_url: avatarUrl, banner_url: bannerUrl });
      if (newName !== selectedArtist) {
        await supabase.from("tracks").update({ artist: newName }).eq("user_id", currentUserId).eq("artist", selectedArtist);
        await refreshTracks();
      }
      setProfile((prev) => ({ ...(prev || { id: currentUserId, username: newName }), username: newName, bio: editBio.trim(), avatar_url: avatarUrl, banner_url: bannerUrl }));
      setSelectedArtist(newName);
      setEditOpen(false);
    } finally { setSaving(false); }
  };

  const displayAvatar = profile?.avatar_url || artistTracks[0]?.coverUrl;
  return (
    <div className="min-w-0 space-y-6">
      <button onClick={() => setSelectedArtist(null)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-neon">
        <ArrowLeft size={14} /> Back
      </button>

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950">
        {profile?.banner_url && <img src={profile.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <div className="relative flex flex-col items-start gap-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-7 sm:flex-row sm:items-center">
          {displayAvatar ? (
            <img src={displayAvatar} alt={selectedArtist} className="h-28 w-28 shrink-0 rounded-full object-cover shadow-2xl ring-2 ring-white/20" />
          ) : (
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-4xl font-extrabold uppercase shadow-2xl ring-2 ring-white/20">
              {selectedArtist[0]}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 rounded-lg bg-black/70 px-3.5 py-1.5 backdrop-blur-md">
              <h1 className="truncate text-2xl font-extrabold tracking-tight">{profile?.username || selectedArtist}</h1>
              {profile?.verified && <BadgeCheck size={18} className="shrink-0 text-sky-400" />}
            </div>
            {profile?.bio && <p className="mt-2 max-w-xl rounded-lg bg-black/55 px-3 py-1.5 text-xs text-white/85 backdrop-blur-md">{profile.bio}</p>}
            <p className="mt-2.5 text-xs font-medium text-white/75">
              {followersCount} {followersCount === 1 ? "Follower" : "Followers"} • {artistTracks.length} {artistTracks.length === 1 ? "Track" : "Tracks"} • {totalPlays} Total Plays
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button onClick={() => copyShareLink({ artist: profile?.username || selectedArtist })} title="Copy profile link" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/80 hover:border-neon hover:text-neon"><Share2 size={14} /></button>
            {isOwner ? (
              <button onClick={openEdit} className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:border-neon hover:text-neon">
                <Pencil size={13} /> Edit Profile
              </button>
            ) : profile?.id && currentUserId ? (
              <button onClick={toggleFollow} className={`rounded-full px-5 py-2 text-xs font-bold transition ${isFollowing ? "border border-neon/50 bg-black/70 text-neon" : "bg-neon text-black hover:brightness-110"}`}>
                {isFollowing ? "Following" : "Follow"}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Artist Stats Overview */}
      {artistTracks.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/5 bg-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Total Plays</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">{totalPlays}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Total Likes</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-neon">{catalogLikes}</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Total Reposts</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">{catalogReposts}</p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-card p-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">Top Track</p>
              <p className="mt-1 truncate text-sm font-bold text-white">{topTrack?.title || "—"}</p>
              <p className="text-[10px] text-white/45">{topTrack?.plays || 0} plays</p>
            </div>
            {topTrack && (
              <button onClick={() => play(topTrack.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neon text-black hover:scale-105">
                <Play size={13} fill="currentColor" className="ml-0.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {(spotlightTrack || isOwner) && (
        <div>
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold"><Pin size={14} className="text-neon" /> Spotlight</h2>
          {spotlightTrack ? (
            <div className="flex items-center gap-4 rounded-2xl border border-neon/25 bg-gradient-to-r from-card via-card to-neon/10 p-4">
              <Cover hue={spotlightTrack.hue} coverUrl={spotlightTrack.coverUrl} className="h-16 w-16 shrink-0 rounded-xl shadow-lg" />
              <div className="min-w-0 flex-1">
                <span className="rounded-full bg-neon/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neon">Pinned Track</span>
                <p className="mt-1 truncate text-base font-bold">{spotlightTrack.title}</p>
                <p className="text-xs text-white/50">{spotlightTrack.genre || "Single"} • {spotlightTrack.plays} plays • {spotlightTrack.duration}</p>
              </div>
              <button onClick={() => play(spotlightTrack.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neon text-black shadow-md transition hover:scale-105">
                {current?.id === spotlightTrack.id && playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/15 bg-card/40 p-4 text-xs text-white/45">
              Click the <span className="font-semibold text-white">Pin</span> icon next to any track below to feature it in your Spotlight.
            </div>
          )}
        </div>
      )}
      {releases.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-bold">EPs & Albums</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {releases.map((rel) => {
              const relTracks = tracks.filter((t) => t.releaseId === rel.id).sort((x, y) => (x.trackNumber || 1) - (y.trackNumber || 1));
              return (
                <div key={rel.id} onClick={() => setSelectedReleaseId(rel.id)} className="group cursor-pointer rounded-xl border border-white/5 bg-card p-3 transition hover:border-neon/40">
                  <div className="relative">
                    <Cover hue={rel.hue} coverUrl={rel.cover_url || undefined} className="aspect-square w-full rounded-lg" />
                    {relTracks.length > 0 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); play(relTracks[0].id, relTracks); }}
                        className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-neon text-black opacity-0 shadow-md transition group-hover:opacity-100"
                      >
                        <Play size={14} fill="currentColor" className="ml-0.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold">{rel.title}</p>
                    <span className="shrink-0 rounded bg-neon/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-neon">{rel.release_type}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/45">{relTracks.length} {relTracks.length === 1 ? "track" : "tracks"}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-sm font-bold">Tracks by {profile?.username || selectedArtist}</h2>
        <div className="rounded-xl border border-white/5 bg-card/60">
          {artistTracks.map((t, i) => {
            const on = current?.id === t.id;
            const isPinned = profile?.spotlight_track_id === t.id;
            return (
              <div key={t.id} onDoubleClick={() => play(t.id)} className={`group grid grid-cols-[1.5rem_1fr_auto] sm:grid-cols-[1.5rem_1fr_4.5rem_3rem_auto] items-center gap-4 px-4 py-2.5 transition hover:bg-white/5 ${on ? "bg-white/5" : ""}`}>
                <button onClick={() => play(t.id)} className="flex h-6 items-center justify-center text-xs text-white/50">
                  <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                  <span className="hidden text-neon group-hover:block">{on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span>
                </button>
                <div className="flex min-w-0 items-center gap-3">
                  <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                    <p className="truncate text-[11px] text-white/45">{t.genre || "Single"}</p>
                  </div>
                </div>
                <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.plays} plays</span>
                  <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.duration}</span>
                <div className="flex items-center gap-2.5">
                  {isOwner && (
                    <button onClick={() => togglePin(t.id)} title={isPinned ? "Unpin" : "Pin to Spotlight"} className={isPinned ? "text-neon" : "text-white/40 hover:text-white"}>
                      <Pin size={13} />
                    </button>
                  )}
                  <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "text-white/40 hover:text-neon"}>
                    <Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                  </button>
                  <TrackMenu track={t} isOwner={isOwner} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {repostedTracks.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold">
            <Repeat2 size={15} className="text-neon" /> Reposts by {profile?.username || selectedArtist}
          </h2>
          <div className="rounded-xl border border-white/5 bg-card/60">
            {repostedTracks.map((t, i) => {
              const on = current?.id === t.id;
              return (
                <div key={t.id} onDoubleClick={() => play(t.id, repostedTracks)} className={`group grid grid-cols-[1.5rem_1fr_auto] sm:grid-cols-[1.5rem_1fr_4.5rem_3rem_auto] items-center gap-4 px-4 py-2.5 transition hover:bg-white/5 ${on ? "bg-white/5" : ""}`}>
                  <button onClick={() => play(t.id, repostedTracks)} className="flex h-6 items-center justify-center text-xs text-white/50">
                    <span className={`group-hover:hidden ${on ? "text-neon" : ""}`}>{on && playing ? <Equalizer /> : i + 1}</span>
                    <span className="hidden text-neon group-hover:block">{on && playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span>
                  </button>
                  <div className="flex min-w-0 items-center gap-3">
                    <Cover hue={t.hue} coverUrl={t.coverUrl} className="h-9 w-9 shrink-0 rounded-md" />
                    <div className="min-w-0">
                      <p className={`truncate text-[13px] font-medium ${on ? "text-neon" : ""}`}>{t.title}</p>
                      <p className="truncate text-[11px] text-white/45">{t.artist}</p>
                    </div>
                  </div>
                  <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.plays} plays</span>
                  <span className="hidden text-[11px] tabular-nums text-white/50 sm:block">{t.duration}</span>
                  <div className="flex items-center gap-2.5">
                    <button onClick={() => toggleLike(t.id)} className={likedIds.has(t.id) ? "text-neon" : "text-white/40 hover:text-neon"}>
                      <Heart size={14} fill={likedIds.has(t.id) ? "currentColor" : "none"} />
                    </button>
                    <TrackMenu track={t} isOwner={Boolean(currentUserId && t.userId === currentUserId)} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleSaveProfile} className="w-full max-w-lg rounded-2xl border border-white/15 bg-bg p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-bold">Edit your profile</h2>
              <button type="button" onClick={() => setEditOpen(false)} className="text-white/50 hover:text-white"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <label className="group relative flex h-28 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-card hover:border-neon">
                {bannerPreview ? <img src={bannerPreview} alt="" className="h-full w-full object-cover" /> : <span className="flex items-center gap-2 text-xs text-white/50 group-hover:text-neon"><ImageIcon size={16} /> Upload banner image</span>}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setBannerFile(f); if (f) setBannerPreview(URL.createObjectURL(f)); }} />
              </label>
              <div className="flex items-center gap-4">
                <label className="group relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-white/20 bg-card hover:border-neon">
                  {avatarPreview ? <img src={avatarPreview} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={18} className="text-white/50 group-hover:text-neon" />}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0] || null; setAvatarFile(f); if (f) setAvatarPreview(URL.createObjectURL(f)); }} />
                </label>
                <input required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Display Name" className="w-full rounded-xl border border-white/10 bg-card px-4 py-2 text-xs outline-none focus:border-neon" />
              </div>
              <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Tell listeners about yourself..." className="w-full rounded-xl border border-white/10 bg-card px-4 py-2.5 text-xs outline-none focus:border-neon" />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setEditOpen(false)} className="rounded-full px-4 py-2 text-xs font-semibold text-white/60 hover:text-white">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center gap-1.5 rounded-full bg-neon px-5 py-2 text-xs font-bold text-black hover:brightness-110 disabled:opacity-50">
                <Check size={14} /> {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
