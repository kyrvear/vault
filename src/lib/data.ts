export type Track = {
  id: string;
  userId?: string;
  title: string;
  artist: string;
  album: string;
  releaseId?: string;
  trackNumber?: number;
  genre?: string;
  tags?: string[];
  description?: string;
  isPublic?: boolean;
  allowDownload?: boolean;
  duration: string;
  plays: string;
  hue: number;
  src: string;
  coverUrl?: string;
  videoUrl?: string;
};

export const tracks: Track[] = [];
export const friends: { id: string; name: string; hue: number }[] = [];
