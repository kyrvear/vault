"use client";
import { usePlayer } from "./PlayerProvider";
import Hero from "./Hero";
import ReleasesRow from "./ReleasesRow";
import TrendyGrid from "./TrendyGrid";
import PopularList from "./PopularList";
import ArtistsGrid from "./ArtistsGrid";
import ArtistProfile from "./ArtistProfile";
import LikedSongsView from "./LikedSongsView";
import ReleaseView from "./ReleaseView";
import PlaylistView from "./PlaylistView";
import SearchResults from "./SearchResults";

export default function MainContent() {
  const { activeTab, selectedArtist, selectedReleaseId, selectedPlaylistId, search } = usePlayer();

  if (search.trim()) {
    return <SearchResults />;
  }

  if (selectedPlaylistId) {
    return <div key={selectedPlaylistId} className="animate-view"><PlaylistView /></div>;
  }

  if (selectedReleaseId) {
    return <div key={selectedReleaseId} className="animate-view"><ReleaseView /></div>;
  }

  if (selectedArtist) {
    return <div key={selectedArtist} className="animate-view"><ArtistProfile /></div>;
  }

  if (activeTab === "Artists") {
    return (
      <div key={activeTab} className="min-w-0 animate-view">
        <ArtistsGrid />
      </div>
    );
  }

  if (activeTab === "Liked") {
    return (
      <div key={activeTab} className="min-w-0 animate-view">
        <LikedSongsView />
      </div>
    );
  }

  return (
    <div key={activeTab} className="min-w-0 animate-view">
      {activeTab === "Discover" && (
        <>
          <Hero />
          <ReleasesRow />
        </>
      )}
      <TrendyGrid />
      <PopularList />
    </div>
  );
}
