"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { tracks as demoTracks, type Track } from "@/lib/data";
import { supabase } from "@/lib/supabase";

type Ctx = {
  tracks: Track[];
  likedIds: Set<string>;
  repostedIds: Set<string>;
  current: Track;
  currentUserId: string | null;
  playing: boolean;
  time: number;
  duration: number;
  volume: number;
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
  playlists: { id: string; user_id: string; title: string; cover_url?: string | null }[];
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
  toggleLike: (id: string) => Promise<void>;
  toggleRepost: (id: string) => Promise<void>;
  addToPlaylist: (playlistId: string, trackId: string) => Promise<boolean>;
  deleteTrack: (id: string) => Promise<void>;
  play: (id: string, customQueue?: Track[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (pct: number) => void;
  setVolume: (v: number) => void;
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
  const audio = useRef<HTMLAudioElement>(null);
  const lastCountedId = useRef<string | null>(null);
  const [tracks, setTracks] = useState<Track[]>(demoTracks);
  const [queue, setQueue] = useState<Track[]>(demoTracks);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [repostedIds, setRepostedIds] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVol] = useState(0.8);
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
  const [playlists, setPlaylists] = useState<{ id: string; user_id: string; title: string; cover_url?: string | null }[]>([]);

  const setActiveTab = (t: string) => {
    setSelectedArtist(null);
    setSelectedReleaseId(null);
    setSelectedPlaylistId(null);
    setActiveTabState(t);
  };

  const activeList = queue.length > 0 ? queue : tracks;
  const current = activeList[index] || activeList[0];

  const refreshPlaylists = useCallback(async () => {
    if (!currentUserId) { setPlaylists([]); return; }
    const { data } = await supabase.from("playlists").select("*").eq("user_id", currentUserId).order("created_at", { ascending: true });
    if (data) setPlaylists(data);
  }, [currentUserId]);

  useEffect(() => { refreshPlaylists(); }, [refreshPlaylists]);

  const createPlaylist = async () => {
    if (!currentUserId) return;
    const title = `My Playlist #${playlists.length + 1}`;
    const { data } = await supabase.from("playlists").insert({ user_id: currentUserId, title }).select().single();
    if (data) {
      await refreshPlaylists();
      setSelectedArtist(null);
      setSelectedReleaseId(null);
      setSelectedPlaylistId(data.id);
    }
  };

  const refreshTracks = useCallback(async () => {
    const { data } = await supabase.from("tracks").select("*").order("created_at", { ascending: false });
    if (data) {
      const mapped = data.map((row) => ({
        id: row.id,
        userId: row.user_id,
        title: row.title,
        artist: row.artist,
        album: row.album || "Single",
        releaseId: row.release_id || undefined,
        trackNumber: row.track_number || 1,
        genre: row.genre || "Hip-Hop & Rap",
        tags: row.tags || [],
        description: row.description || "",
        isPublic: row.is_public ?? true,
        allowDownload: row.allow_download ?? false,
        duration: row.duration || "0:00",
        plays: String(row.plays || 0),
        hue: row.hue ?? 280,
        src: row.audio_url,
        coverUrl: row.cover_url || undefined,
      }));
      setTracks(mapped);
      setQueue((prev) => (prev.length === 0 ? mapped : prev));
    }
  }, []);

  const loadLikes = useCallback(async (uid: string | null) => {
    if (!uid) { setLikedIds(new Set()); setRepostedIds(new Set()); return; }
    const { data } = await supabase.from("likes").select("track_id").eq("user_id", uid);
    if (data) setLikedIds(new Set(data.map((r) => r.track_id)));
    const { data: reps } = await supabase.from("reposts").select("track_id").eq("user_id", uid);
    if (reps) setRepostedIds(new Set(reps.map((r) => r.track_id)));
  }, []);

  useEffect(() => {
    refreshTracks();
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id ?? null;
      setCurrentUserId(uid);
      loadLikes(uid);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const uid = session?.user?.id ?? null;
      setCurrentUserId(uid);
      loadLikes(uid);
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshTracks, loadLikes]);

  useEffect(() => {
    const a = audio.current;
    if (!a || !current) return;
    if (playing) {
      a.play().catch(() => setPlaying(false));
      if (lastCountedId.current !== current.id) {
        lastCountedId.current = current.id;
        supabase.rpc("increment_play", { track_uuid: current.id }).then(() => {
          setTracks((prev) => prev.map((t) => (t.id === current.id ? { ...t, plays: String((parseInt(t.plays, 10) || 0) + 1) } : t)));
          setQueue((prev) => prev.map((t) => (t.id === current.id ? { ...t, plays: String((parseInt(t.plays, 10) || 0) + 1) } : t)));
        });
      }
    } else a.pause();
  }, [playing, index, current]);

  useEffect(() => { if (audio.current) audio.current.volume = volume; }, [volume]);

  const next = useCallback(() => {
    if (activeList.length === 0) return;
    lastCountedId.current = null;
    if (shuffle && activeList.length > 1) {
      let r = index;
      while (r === index) r = Math.floor(Math.random() * activeList.length);
      setIndex(r);
      setPlaying(true);
      return;
    }
    if (index + 1 < activeList.length) {
      setIndex(index + 1);
      setPlaying(true);
    } else if (repeat) {
      setIndex(0);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [activeList.length, index, shuffle, repeat]);

  const prev = useCallback(() => {
    if (activeList.length === 0) return;
    if (audio.current && audio.current.currentTime > 3) { audio.current.currentTime = 0; return; }
    lastCountedId.current = null;
    setIndex((i) => Math.max(0, i - 1));
    setPlaying(true);
  }, [activeList.length]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: current.album || "Vault.",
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

    if (current?.id === id && !customQueue) {
      setPlaying((p) => !p);
    } else {
      lastCountedId.current = null;
      setIndex(i);
      setPlaying(true);
    }
  };

  const seek = (pct: number) => {
    if (audio.current && duration) audio.current.currentTime = Math.min(Math.max(pct, 0), 1) * duration;
  };

  const toggleLike = async (id: string) => {
    if (!currentUserId) return;
    const isLiked = likedIds.has(id);
    setLikedIds((s) => { const n = new Set(s); isLiked ? n.delete(id) : n.add(id); return n; });
    if (isLiked) await supabase.from("likes").delete().match({ user_id: currentUserId, track_id: id });
    else await supabase.from("likes").insert({ user_id: currentUserId, track_id: id });
  };

  const toggleRepost = async (id: string) => {
    if (!currentUserId) return;
    const isRep = repostedIds.has(id);
    setRepostedIds((s) => { const n = new Set(s); isRep ? n.delete(id) : n.add(id); return n; });
    if (isRep) await supabase.from("reposts").delete().match({ user_id: currentUserId, track_id: id });
    else await supabase.from("reposts").insert({ user_id: currentUserId, track_id: id });
  };

  const addToPlaylist = async (playlistId: string, trackId: string) => {
    if (!currentUserId) return false;
    const { count } = await supabase.from("playlist_tracks").select("*", { count: "exact", head: true }).eq("playlist_id", playlistId);
    const { error } = await supabase.from("playlist_tracks").insert({ playlist_id: playlistId, track_id: trackId, position: (count || 0) + 1 });
    return !error;
  };

  const deleteTrack = async (id: string) => {
    await supabase.from("tracks").delete().eq("id", id);
    await refreshTracks();
  };

  return (
    <PlayerCtx.Provider
      value={{
        tracks, likedIds, repostedIds, current, currentUserId, playing, time, duration, volume, shuffle, repeat,
        search, activeTab, uploadOpen, releaseOpen, editingTrack, selectedArtist, selectedReleaseId, selectedPlaylistId, playlists,
        setSearch, setActiveTab, setUploadOpen, setReleaseOpen, setEditingTrack, setSelectedArtist, setSelectedReleaseId, setSelectedPlaylistId, createPlaylist, refreshPlaylists, refreshTracks, toggleLike, toggleRepost, addToPlaylist, deleteTrack,
        play, toggle: () => setPlaying((p) => !p), next, prev, seek, setVolume: setVol,
        toggleShuffle: () => setShuffle((s) => !s), toggleRepeat: () => setRepeat((r) => !r),
      }}
    >
      {children}
      <audio
        ref={audio}
        src={current?.src}
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => { if (repeat && audio.current && activeList.length === 1) { audio.current.currentTime = 0; audio.current.play(); } else next(); }}
      />
    </PlayerCtx.Provider>
  );
}
