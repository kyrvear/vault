import { Disc3 } from "lucide-react";

export default function Cover({ hue, coverUrl, className = "" }: { hue: number; coverUrl?: string; className?: string }) {
  if (coverUrl) {
    return <img src={coverUrl} alt="" className={`object-cover ${className}`} />;
  }
  return (
    <div
      className={`flex items-center justify-center text-white/30 ${className}`}
      style={{ backgroundImage: `linear-gradient(135deg,hsl(${hue} 80% 55%),hsl(${(hue + 60) % 360} 70% 25%))` }}
    >
      <Disc3 className="h-1/3 w-1/3" />
    </div>
  );
}
