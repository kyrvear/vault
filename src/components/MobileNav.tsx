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
    <nav className="grid shrink-0 grid-cols-4 border-t border-white/10 bg-bg/95 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      {tabs.map(({ label, display, icon: Icon }) => {
        const active = activeTab === label && !selectedPlaylistId;
        return (
          <button
            key={label}
            onClick={() => setActiveTab(label)}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition ${
              active ? "text-neon" : "text-white/50 hover:text-white"
            }`}
          >
            <Icon size={18} />
            <span>{display || label}</span>
          </button>
        );
      })}
    </nav>
  );
}
