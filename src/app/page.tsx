import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import MainContent from "@/components/MainContent";
import RightPanel from "@/components/RightPanel";
import PlayerBar from "@/components/PlayerBar";
import MobileNav from "@/components/MobileNav";
import UploadModal from "@/components/UploadModal";
import ReleaseModal from "@/components/ReleaseModal";
import AmbientBackdrop from "@/components/AmbientBackdrop";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const trackId = typeof params.track === "string" ? params.track : undefined;
  const releaseId = typeof params.release === "string" ? params.release : undefined;
  const playlistId = typeof params.playlist === "string" ? params.playlist : undefined;
  const artistName = typeof params.artist === "string" ? params.artist : undefined;

  const baseUrl = "https://vercel.app";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let title = "Vault. — Stream & Share";
  let description = "Independent music streaming & creator vault.";
  let kind = "VAULT.";
  let cover = "";
  let hue = "200";

  if (supabaseUrl && supabaseKey) {
    const sb = createClient(supabaseUrl, supabaseKey);

    if (trackId) {
      const { data } = await sb.from("tracks").select("title, artist, album, cover_url, hue").eq("id", trackId).maybeSingle();
      if (data) {
        title = `${data.title} — ${data.artist}`;
        description = `Listen on Vault.${data.album ? ` • ${data.album}` : ""}`;
        kind = "SONG";
        cover = data.cover_url || "";
        hue = String(data.hue ?? 200);
      }
    } else if (releaseId) {
      const { data } = await sb.from("releases").select("title, artist, release_type, cover_url, hue").eq("id", releaseId).maybeSingle();
      if (data) {
        title = `${data.title} — ${data.artist}`;
        description = `Stream ${data.release_type || "Album"} on Vault.`;
        kind = (data.release_type || "ALBUM").toUpperCase();
        cover = data.cover_url || "";
        hue = String(data.hue ?? 200);
      }
    } else if (playlistId) {
      const { data } = await sb.from("playlists").select("title, cover_url").eq("id", playlistId).maybeSingle();
      if (data) {
        title = data.title;
        description = "Curated Playlist on Vault.";
        kind = "PLAYLIST";
        cover = data.cover_url || "";
      }
    } else if (artistName) {
      const { data } = await sb.from("profiles").select("username, bio, avatar_url").ilike("username", artistName).maybeSingle();
      if (data) {
        title = data.username;
        description = data.bio || `Listen to ${data.username} on Vault.`;
        kind = "ARTIST";
        cover = data.avatar_url || "";
      }
    }
  }

  const ogParams = new URLSearchParams({
    title: title.split(" — ")[0],
    subtitle: title.includes(" — ") ? title.split(" — ")[1] : description,
    kind,
    hue,
  });
  if (cover) ogParams.set("cover", cover);

  const ogImageUrl = `${baseUrl}/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "Vault.",
      type: "music.song",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function DynamicMarker() {
  await connection();
  return null;
}

export default function Home() {
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-bg">
      <AmbientBackdrop />
      <div className="relative z-10 flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-6 sm:pt-5">
          <TopBar />
          <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto overflow-x-hidden touch-pan-y pb-36 sm:pb-28 xl:grid-cols-[1fr_260px]">
            <MainContent />
            <RightPanel />
          </div>
        </div>
      </div>

      {/* Floating Mobile Liquid Glass Dock + Desktop Liquid Glass Player */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:left-60 sm:px-6 sm:pb-5">
        <PlayerBar />
        <MobileNav />
      </div>

      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <UploadModal />
      <ReleaseModal />
    </div>
  );
}
