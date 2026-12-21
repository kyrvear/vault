"use client";

export default function Equalizer() {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      <span className="h-3.5 w-[2.5px] rounded-full bg-neon animate-eq-1" />
      <span className="h-3.5 w-[2.5px] rounded-full bg-neon animate-eq-2" />
      <span className="h-3.5 w-[2.5px] rounded-full bg-neon animate-eq-3" />
    </span>
  );
}
