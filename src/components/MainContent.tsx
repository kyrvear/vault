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
    return <PlaylistView />;
  }

  if (selectedReleaseId) {
    return <ReleaseView />;
  }

  if (selectedArtist) {
    return <ArtistProfile />;
  }

  if (activeTab === "Artists") {
    return (
      <div className="min-w-0">
        <ArtistsGrid />
      </div>
    );
  }

  if (activeTab === "Liked") {
    return (
      <div className="min-w-0">
        <LikedSongsView />
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <Hero />
      <ReleasesRow />
      <TrendyGrid />
      <PopularList />
    </div>
  );
}
