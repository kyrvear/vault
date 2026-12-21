"use client";
import { LayoutGrid, TrendingUp, Mic2, Library } from "lucide-react";
import { usePlayer } from "./PlayerProvider";

const tabs = [
  { label: "Discover", icon: LayoutGrid },
  { label: "Trends", icon: TrendingUp },
  { label: "Artists", icon: Mic2 },
  { label: "Liked", display: "Library", icon: Library },
];

export default function MobileNav() {
  const { activeTab, setActiveTab, selectedPlaylistId } = usePlayer();

  return (
    <nav className="pointer-events-auto grid grid-cols-4 gap-1 rounded-full border border-white/15 bg-zinc-900/65 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.65),inset_0_1px_0_0_rgba(255,255,255,0.18)] backdrop-blur-2xl backdrop-saturate-150 lg:hidden">
      {tabs.map(({ label, display, icon: Icon }) => {
        const active = activeTab === label && !selectedPlaylistId;
        return (
          <button
            key={label}
            onClick={() => setActiveTab(label)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition ${
              active
                ? "bg-white/[0.12] text-neon shadow-[inset_0_1px_0_0_rgba(255,255,255,0.15)]"
                : "text-white/65 hover:text-white"
            }`}
          >
            <Icon size={17} strokeWidth={active ? 2.3 : 1.9} />
            <span>{display || label}</span>
          </button>
        );
      })}
    </nav>
  );
}
