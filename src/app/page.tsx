import Sidebar from "@/components/Sidebar";
import AmbientBackdrop from "@/components/AmbientBackdrop";
import TopBar from "@/components/TopBar";
import MainContent from "@/components/MainContent";
import RightPanel from "@/components/RightPanel";
import PlayerBar from "@/components/PlayerBar";
import MobileNav from "@/components/MobileNav";
import UploadModal from "@/components/UploadModal";
import ReleaseModal from "@/components/ReleaseModal";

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

      {/* Floating Mobile Liquid Glass Dock + Desktop Player */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:left-60 sm:px-6 sm:pb-5">
        <PlayerBar />
        <MobileNav />
      </div>

      <UploadModal />
      <ReleaseModal />
    </div>
  );
}
