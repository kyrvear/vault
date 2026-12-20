"use client";
import { useEffect, useRef, useState } from "react";
import { Search, Upload, X, LogOut, Disc3, User as UserIcon, AudioWaveform } from "lucide-react";
import { usePlayer } from "./PlayerProvider";
import { supabase } from "@/lib/supabase";
import AuthModal from "./AuthModal";
import type { User } from "@supabase/supabase-js";

const tabs = ["Discover", "Popular", "Latest", "Trending"];

export default function TopBar() {
  const { search, setSearch, activeTab, setActiveTab, setUploadOpen, setReleaseOpen, setSelectedArtist, selectedArtist } = usePlayer();
  const [user, setUser] = useState<User | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) { setAvatarUrl(null); setProfileName(null); return; }
    supabase.from("profiles").select("username, avatar_url").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setAvatarUrl(data.avatar_url || null);
        setProfileName(data.username || null);
      }
    });
  }, [user, selectedArtist]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const displayName = profileName || user?.user_metadata?.username || user?.email?.split("@")[0] || "U";

  return (
    <>
      <header className="mb-4 space-y-2.5 sm:mb-5">
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Mobile Brand Logo */}
          <button onClick={() => setActiveTab("Discover")} className="flex items-center gap-1.5 lg:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neon text-black shadow-[0_0_12px_rgba(56,189,248,0.4)]">
              <AudioWaveform size={15} />
            </span>
            <span className="text-sm font-bold tracking-tight">Vault.</span>
          </button>

          {/* Desktop/Tablet Filter Tabs */}
          <div className="hidden gap-5 sm:flex">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`relative shrink-0 pb-1.5 text-[13px] font-medium ${activeTab === t && !selectedArtist ? "text-white" : "text-white/45 hover:text-white"}`}
              >
                {t}
                {activeTab === t && !selectedArtist && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded bg-neon" />}
              </button>
            ))}
          </div>

          {/* Desktop Search Bar */}
          <div className="relative ml-auto hidden w-64 md:block">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search songs, albums, or artists..."
              className="w-full rounded-full border border-white/10 bg-card py-2 pl-10 pr-8 text-xs outline-none placeholder:text-white/35 focus:border-neon/60"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                <X size={13} />
              </button>
            )}
          </div>

          {/* Mobile Search Toggle */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-white/70 hover:text-neon md:hidden"
          >
            <Search size={14} />
          </button>

          <button
            onClick={() => (!user ? setAuthOpen(true) : setUploadOpen(true))}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-neon px-3 py-1.5 text-xs font-semibold text-black hover:brightness-110 sm:px-4 sm:py-2"
          >
            <Upload size={13} /> <span className="hidden sm:inline">Upload</span>
          </button>

          <button
            onClick={() => (!user ? setAuthOpen(true) : setReleaseOpen(true))}
            title="Create EP / Album"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-neon/40 bg-neon/10 px-2.5 py-1.5 text-xs font-semibold text-neon hover:bg-neon/20 sm:px-3.5 sm:py-2"
          >
            <Disc3 size={13} /> <span className="hidden sm:inline">+ EP / Album</span>
          </button>

          {/* Avatar Dropdown Menu (Profile + Sign Out) */}
          {user ? (
            <div ref={avatarRef} className="relative shrink-0">
              <button
                onClick={() => setAvatarMenuOpen(!avatarMenuOpen)}
                title={displayName}
                className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-indigo-500 text-xs font-bold uppercase ring-2 ring-white/10 hover:ring-neon sm:h-9 sm:w-9"
              >
                {avatarUrl ? <img src={avatarUrl} alt={displayName} className="h-full w-full rounded-full object-cover" /> : displayName[0]}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-neon" />
              </button>

              {avatarMenuOpen && (
                <div className="absolute right-0 top-11 z-50 w-44 rounded-xl border border-white/15 bg-[#161124] p-1.5 text-xs shadow-2xl">
                  <div className="border-b border-white/10 px-2.5 py-1.5">
                    <p className="truncate font-bold text-white">{displayName}</p>
                    <p className="truncate text-[10px] text-white/45">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedArtist(displayName);
                      setAvatarMenuOpen(false);
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-white/85 hover:bg-white/10 hover:text-neon"
                  >
                    <UserIcon size={13} /> Profile
                  </button>
                  <button
                    onClick={() => {
                      setAvatarMenuOpen(false);
                      supabase.auth.signOut();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-red-400 hover:bg-red-500/15"
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => setAuthOpen(true)} className="shrink-0 rounded-full border border-white/15 bg-card px-3 py-1.5 text-xs font-semibold text-white hover:border-neon hover:text-neon">
              Sign In
            </button>
          )}
        </div>

        {mobileSearchOpen && (
          <div className="relative md:hidden">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search songs, albums, or artists..."
              className="w-full rounded-full border border-white/10 bg-card py-2 pl-9 pr-8 text-xs outline-none placeholder:text-white/35 focus:border-neon"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                <X size={13} />
              </button>
            )}
          </div>
        )}
      </header>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
