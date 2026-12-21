"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { tracks as demoTracks, type Track } from "@/lib/data";
import { supabase } from "@/lib/supabase";

export type PlaylistItem = { id: string; user_id: string; title: string; cover_url?: string | null; isCollab?: boolean };

type Ctx = {
  tracks: Track[];
  likedIds: Set<string>;
  repostedIds: Set<string>;
  followingIds: Set<string>;
  current: Track;
  currentUserId: string | null;
  playing: boolean;
  time: number;
  duration: number;
  volume: number;
  crossfadeSec: number;
  shuffle: boolean;
  repeat: boolean;
  search: string;
  activeTab: string;
  uploadOpen: boolean;
  releaseOpen: boolean;
  editingTrack: Track | null;
  selectedArtist: string | null;
  selectedReleaseId: string | null;
  selectedPlaylistId: string | null;
  playlists: PlaylistItem[];
  setSearch: (s: string) => void;
  setActiveTab: (t: string) => void;
  setUploadOpen: (o: boolean) => void;
  setReleaseOpen: (o: boolean) => void;
  setEditingTrack: (t: Track | null) => void;
  setSelectedArtist: (name: string | null) => void;
  setSelectedReleaseId: (id: string | null) => void;
  setSelectedPlaylistId: (id: string | null) => void;
  createPlaylist: () => Promise<void>;
  refreshPlaylists: () => Promise<void>;
  refreshTracks: () => Promise<void>;
  refreshFollowing: () => Promise<void>;
  toggleLike: (id: string) => Promise<void>;
  toggleRepost: (id: string) => Promise<void>;
  addToPlaylist: (playlistId: string, trackId: string) => Promise<boolean>;
  deleteTrack: (id: string) => Promise<void>;
  copyShareLink: (params: Record<string, string>) => void;
  play: (id: string, customQueue?: Track[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (pct: number) => void;
  setVolume: (v: number) => void;
  setCrossfadeSec: (sec: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
};

const PlayerCtx = createContext<Ctx | null>(null);

export const usePlayer = () => {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error("usePlayer must be used inside PlayerProvider");
  return c;
};

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const deckA = useRef<HTMLAudioElement>(null);
  const deckB = useRef<HTMLAudioElement>(null);
  const activeDeckRef = useRef<"A" | "B">("A");
  const fadingOutDeckRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const crossfadeTriggeredRef = useRef(false);
  const skipNormalLoadRef = useRef(false);
  const lastCountedId = useRef<string | null>(null);
  const handledDeepLink = useRef(false);

  const [tracks, setTracks] = useState<Track[]>(demoTracks);
  const [queue, setQueue] = useState<Track[]>(demoTracks);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [repostedIds, setRepostedIds] = useState<Set<string>>(new Set());
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVol] = useState(0.8);
  const [crossfadeSec, setCrossfadeSecState] = useState<number>(4);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTabState] = useState("Discover");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [selectedReleaseId, setSelectedReleaseId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("vault_crossfade_sec");
    if (saved !== null) setCrossfadeSecState(Number(saved));
  }, []);

  const setCrossfadeSec = (sec: number) => {
    setCrossfadeSecState(sec);
    if (typeof window !== "undefined") localStorage.setItem("vault_crossfade_sec", String(sec));
  };

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2400); };

  const copyShareLink = (params: Record<string, string>) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.origin);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    navigator.clipboard?.writeText(url.toString());
    showToast("Link copied to clipboard");
  };

  const setActiveTab = (t: string) => { setSelectedArtist(null); setSelectedReleaseId(null); setSelectedPlaylistId(null); setActiveTabState(t); };

  const activeList = queue.length > 0 ? queue : tracks;
  const current = activeList[index] || activeList[0];

  const getActiveAudio = () => (activeDeckRef.current === "A" ? deckA.current : deckB.current);
  const getStandbyAudio = () => (activeDeckRef.current === "A" ? deckB.current : deckA.current);

  const stopAnyFade = useCallback(() => {
    if (fadeTimerRef.current) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (fadingOutDeckRef.current) {
      fadingOutDeckRef.current.pause();
      fadingOutDeckRef.current.currentTime = 0;
      fadingOutDeckRef.current = null;
    }
  }, []);

  const countPlayOnce = useCallback((trackId: string) => {
    if (lastCountedId.current === trackId) return;
    lastCountedId.current = trackId;
    supabase.rpc("increment_play", { track_uuid: trackId }).then(() => {
      setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, plays: String((parseInt(t.plays, 10) || 0) + 1) } : t)));
      setQueue((prev) => prev.map((t) => (t.id === trackId ? { ...t, plays: String((parseInt(t.plays, 10) || 0) + 1) } : t)));
    });
  }, []);
  const refreshPlaylists = useCallback(async () => {
    if (!currentUserId) { setPlaylists([]); return; }
    const { data: own } = await supabase.from("playlists").select("*").eq("user_id", currentUserId).order("created_at", { ascending: true });
    const { data: collabs } = await supabase.from("playlist_collaborators").select("playlist_id").eq("user_id", currentUserId);
    const collabIds = (collabs || []).map((c) => c.playlist_id);
    let shared: PlaylistItem[] = [];
    if (collabIds.length > 0) {
      const { data: sharedRows } = await supabase.from("playlists").select("*").in("id", collabIds);
      if (sharedRows) shared = sharedRows.map((r) => ({ ...r, isCollab: true }));
    }
    setPlaylists([...(own || []), ...shared]);
  }, [currentUserId]);

  useEffect(() => { refreshPlaylists(); }, [refreshPlaylists]);

  const createPlaylist = async () => {
    if (!currentUserId) return;
    const { data } = await supabase.from("playlists").insert({ user_id: currentUserId, title: `My Playlist #${playlists.length + 1}` }).select().single();
    if (data) { await refreshPlaylists(); setSelectedArtist(null); setSelectedReleaseId(null); setSelectedPlaylistId(data.id); }
  };

  const refreshTracks = useCallback(async () => {
    const { data } = await supabase.from("tracks").select("*").order("created_at", { ascending: false });
    if (data) {
      const mapped = data.map((row) => ({
        id: row.id, userId: row.user_id, title: row.title, artist: row.artist, album: row.album || "Single",
        releaseId: row.release_id || undefined, trackNumber: row.track_number || 1, genre: row.genre || "Hip-Hop & Rap",
        tags: row.tags || [], description: row.description || "", isPublic: row.is_public ?? true,
        allowDownload: row.allow_download ?? false, duration: row.duration || "0:00", plays: String(row.plays || 0),
        hue: row.hue ?? 280, src: row.audio_url, coverUrl: row.cover_url || undefined, videoUrl: row.video_url || undefined,
      }));
      setTracks(mapped);
      setQueue((prev) => (prev.length === 0 ? mapped : prev));
    }
  }, []);

  const refreshFollowing = useCallback(async () => {
    if (!currentUserId) { setFollowingIds(new Set()); return; }
    const { data } = await supabase.from("follows").select("following_id").eq("follower_id", currentUserId);
    if (data) setFollowingIds(new Set(data.map((r) => r.following_id)));
  }, [currentUserId]);

  const loadUserSets = useCallback(async (uid: string | null) => {
    if (!uid) { setLikedIds(new Set()); setRepostedIds(new Set()); setFollowingIds(new Set()); return; }
    const [likesRes, repsRes, folRes] = await Promise.all([
      supabase.from("likes").select("track_id").eq("user_id", uid),
      supabase.from("reposts").select("track_id").eq("user_id", uid),
      supabase.from("follows").select("following_id").eq("follower_id", uid),
    ]);
    if (likesRes.data) setLikedIds(new Set(likesRes.data.map((r) => r.track_id)));
    if (repsRes.data) setRepostedIds(new Set(repsRes.data.map((r) => r.track_id)));
    if (folRes.data) setFollowingIds(new Set(folRes.data.map((r) => r.following_id)));
  }, []);

  useEffect(() => {
    refreshTracks();
    supabase.auth.getUser().then(({ data }) => { const uid = data.user?.id ?? null; setCurrentUserId(uid); loadUserSets(uid); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { const uid = session?.user?.id ?? null; setCurrentUserId(uid); loadUserSets(uid); });
    return () => sub.subscription.unsubscribe();
  }, [refreshTracks, loadUserSets]);

  useEffect(() => {
    if (handledDeepLink.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const artistParam = params.get("artist"), releaseParam = params.get("release"), playlistParam = params.get("playlist"), trackParam = params.get("track");
    if (artistParam) { setSelectedArtist(artistParam); handledDeepLink.current = true; }
    else if (releaseParam) { setSelectedReleaseId(releaseParam); handledDeepLink.current = true; }
    else if (playlistParam) { setSelectedPlaylistId(playlistParam); handledDeepLink.current = true; }
    else if (trackParam && tracks.length > 0) {
      const idx = tracks.findIndex((t) => t.id === trackParam);
      if (idx !== -1) { setQueue(tracks); setIndex(idx); }
      handledDeepLink.current = true;
    }
  }, [tracks]);

  const triggerCrossfadeToIndex = useCallback((nextIdx: number, fadeSeconds: number) => {
    const nextTrack = activeList[nextIdx];
    const outgoing = getActiveAudio();
    const incoming = getStandbyAudio();
    if (!nextTrack || !outgoing || !incoming) return;

    stopAnyFade();
    activeDeckRef.current = activeDeckRef.current === "A" ? "B" : "A";
    fadingOutDeckRef.current = outgoing;
    skipNormalLoadRef.current = true;
    crossfadeTriggeredRef.current = false;
    lastCountedId.current = null;

    incoming.src = nextTrack.src;
    incoming.currentTime = 0;
    incoming.volume = 0;
    incoming.play().catch(() => {});

    setIndex(nextIdx);
    setTime(0);
    setPlaying(true);
    countPlayOnce(nextTrack.id);

    const startTime = performance.now();
    const totalMs = Math.max(300, fadeSeconds * 1000);

    fadeTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(1, elapsed / totalMs);
      // Equal-power sine/cosine curve prevents any volume dip in the middle of the blend
      const outGain = Math.cos(progress * (Math.PI / 2));
      const inGain = Math.sin(progress * (Math.PI / 2));

      if (fadingOutDeckRef.current) fadingOutDeckRef.current.volume = Math.max(0, Math.min(1, volume * outGain));
      incoming.volume = Math.max(0, Math.min(1, volume * inGain));

      if (progress >= 1) {
        stopAnyFade();
        incoming.volume = volume;
      }
    }, 40);
  }, [activeList, volume, stopAnyFade, countPlayOnce]);
  useEffect(() => {
    const a = getActiveAudio();
    if (!a || !current) return;

    if (skipNormalLoadRef.current) {
      skipNormalLoadRef.current = false;
      return;
    }

    stopAnyFade();
    crossfadeTriggeredRef.current = false;

    if (a.src !== current.src) {
      a.src = current.src;
      a.currentTime = 0;
    }
    a.volume = volume;

    if (playing) {
      a.play().catch(() => setPlaying(false));
      countPlayOnce(current.id);
    } else {
      a.pause();
    }
  }, [playing, index, current, stopAnyFade, countPlayOnce]);

  useEffect(() => {
    const a = getActiveAudio();
    if (a && !fadeTimerRef.current) a.volume = volume;
  }, [volume]);

  const getNextIndex = useCallback(() => {
    if (activeList.length === 0) return -1;
    if (shuffle && activeList.length > 1) {
      let r = index;
      while (r === index) r = Math.floor(Math.random() * activeList.length);
      return r;
    }
    if (index + 1 < activeList.length) return index + 1;
    if (repeat) return 0;
    return -1;
  }, [activeList.length, index, shuffle, repeat]);

  const next = useCallback(() => {
    const nextIdx = getNextIndex();
    if (nextIdx === -1) {
      stopAnyFade();
      setPlaying(false);
      return;
    }
    lastCountedId.current = null;
    setIndex(nextIdx);
    setPlaying(true);
  }, [getNextIndex, stopAnyFade]);

  const prev = useCallback(() => {
    if (activeList.length === 0) return;
    const a = getActiveAudio();
    if (a && a.currentTime > 3) { a.currentTime = 0; return; }
    lastCountedId.current = null;
    setIndex((i) => Math.max(0, i - 1));
    setPlaying(true);
  }, [activeList.length]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title, artist: current.artist, album: current.album || "Vault.",
      artwork: current.coverUrl ? [{ src: current.coverUrl, sizes: "512x512", type: "image/png" }] : [],
    });
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    navigator.mediaSession.setActionHandler("play", () => setPlaying(true));
    navigator.mediaSession.setActionHandler("pause", () => setPlaying(false));
    navigator.mediaSession.setActionHandler("previoustrack", prev);
    navigator.mediaSession.setActionHandler("nexttrack", next);
  }, [current, playing, prev, next]);

  const play = (id: string, customQueue?: Track[]) => {
    const listToUse = customQueue && customQueue.length > 0 ? customQueue : tracks;
    const i = listToUse.findIndex((t) => t.id === id);
    if (i === -1) return;
    if (customQueue) setQueue(customQueue);
    else if (queue.length !== tracks.length) setQueue(tracks);
    if (current?.id === id && !customQueue) setPlaying((p) => !p);
    else { lastCountedId.current = null; setIndex(i); setPlaying(true); }
  };

  const seek = (pct: number) => {
    const a = getActiveAudio();
    if (a && duration) {
      crossfadeTriggeredRef.current = false;
      a.currentTime = Math.min(Math.max(pct, 0), 1) * duration;
    }
  };

  const handleTimeUpdate = (deckName: "A" | "B", e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (activeDeckRef.current !== deckName) return;
    const el = e.currentTarget;
    const cur = el.currentTime;
    const dur = el.duration || 0;
    setTime(cur);

    if (
      playing &&
      crossfadeSec > 0 &&
      !crossfadeTriggeredRef.current &&
      dur > Math.max(15, crossfadeSec + 3) &&
      dur - cur <= crossfadeSec
    ) {
      const nextIdx = getNextIndex();
      if (nextIdx !== -1 && (nextIdx !== index || activeList.length > 1)) {
        crossfadeTriggeredRef.current = true;
        triggerCrossfadeToIndex(nextIdx, crossfadeSec);
      }
    }
  };

  const handleLoadedMetadata = (deckName: "A" | "B", e: React.SyntheticEvent<HTMLAudioElement>) => {
    if (activeDeckRef.current === deckName) setDuration(e.currentTarget.duration);
  };

  const handleEnded = (deckName: "A" | "B") => {
    if (activeDeckRef.current !== deckName) return;
    const a = getActiveAudio();
    if (repeat && a && activeList.length === 1) {
      a.currentTime = 0;
      a.play();
    } else {
      next();
    }
  };

  const toggleLike = async (id: string) => {
    if (!currentUserId) return;
    const isLiked = likedIds.has(id);
    setLikedIds((s) => { const n = new Set(s); isLiked ? n.delete(id) : n.add(id); return n; });
    if (isLiked) await supabase.from("likes").delete().match({ user_id: currentUserId, track_id: id });
    else {
      await supabase.from("likes").insert({ user_id: currentUserId, track_id: id });
      const targetTrack = tracks.find((t) => t.id === id);
      if (targetTrack?.userId && targetTrack.userId !== currentUserId) {
        await supabase.from("notifications").insert({ user_id: targetTrack.userId, actor_id: currentUserId, type: "like", track_id: id });
      }
    }
  };

  const toggleRepost = async (id: string) => {
    if (!currentUserId) return;
    const isRep = repostedIds.has(id);
    setRepostedIds((s) => { const n = new Set(s); isRep ? n.delete(id) : n.add(id); return n; });
    if (isRep) await supabase.from("reposts").delete().match({ user_id: currentUserId, track_id: id });
    else {
      await supabase.from("reposts").insert({ user_id: currentUserId, track_id: id });
      const targetTrack = tracks.find((t) => t.id === id);
      if (targetTrack?.userId && targetTrack.userId !== currentUserId) {
        await supabase.from("notifications").insert({ user_id: targetTrack.userId, actor_id: currentUserId, type: "repost", track_id: id });
      }
    }
  };

  const addToPlaylist = async (playlistId: string, trackId: string) => {
    if (!currentUserId) return false;
    const { count } = await supabase.from("playlist_tracks").select("*", { count: "exact", head: true }).eq("playlist_id", playlistId);
    const { error } = await supabase.from("playlist_tracks").insert({ playlist_id: playlistId, track_id: trackId, position: (count || 0) + 1 });
    if (!error) showToast("Added to playlist");
    return !error;
  };

  const deleteTrack = async (id: string) => {
    await supabase.from("tracks").delete().eq("id", id);
    await refreshTracks();
  };

  return (
    <PlayerCtx.Provider
      value={{
        tracks, likedIds, repostedIds, followingIds, current, currentUserId, playing, time, duration, volume, crossfadeSec, shuffle, repeat,
        search, activeTab, uploadOpen, releaseOpen, editingTrack, selectedArtist, selectedReleaseId, selectedPlaylistId, playlists,
        setSearch, setActiveTab, setUploadOpen, setReleaseOpen, setEditingTrack, setSelectedArtist, setSelectedReleaseId, setSelectedPlaylistId,
        createPlaylist, refreshPlaylists, refreshTracks, refreshFollowing, toggleLike, toggleRepost, addToPlaylist, deleteTrack, copyShareLink,
        play, toggle: () => setPlaying((p) => !p), next, prev, seek, setVolume: setVol, setCrossfadeSec,
        toggleShuffle: () => setShuffle((s) => !s), toggleRepeat: () => setRepeat((r) => !r),
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-zinc-900/95 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-xl">
          {toast}
        </div>
      )}
      <audio ref={deckA} preload="metadata" onTimeUpdate={(e) => handleTimeUpdate("A", e)} onLoadedMetadata={(e) => handleLoadedMetadata("A", e)} onEnded={() => handleEnded("A")} />
      <audio ref={deckB} preload="metadata" onTimeUpdate={(e) => handleTimeUpdate("B", e)} onLoadedMetadata={(e) => handleLoadedMetadata("B", e)} onEnded={() => handleEnded("B")} />
    </PlayerCtx.Provider>
  );
}
