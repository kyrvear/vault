import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import MainContent from "@/components/MainContent";
import RightPanel from "@/components/RightPanel";
import PlayerBar from "@/components/PlayerBar";
import MobileNav from "@/components/MobileNav";
import UploadModal from "@/components/UploadModal";
import ReleaseModal from "@/components/ReleaseModal";

export default function Home() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col px-4 pt-4 sm:px-6 sm:pt-5">
          <TopBar />
          <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto pb-6 xl:grid-cols-[1fr_260px]">
            <MainContent />
            <RightPanel />
          </div>
        </div>
      </div>
      <PlayerBar />
      <MobileNav />
      <UploadModal />
      <ReleaseModal />
    </div>
  );
}
