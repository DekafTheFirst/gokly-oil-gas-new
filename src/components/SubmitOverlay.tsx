import { Loader2 } from "lucide-react";

export function SubmitOverlay({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#f8f9ff]/60 backdrop-blur-[2px]"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-12 w-12 animate-spin text-[#1b7a43]" />
      <div className="flex flex-col items-center gap-1">
        <p className="text-base font-bold text-[#121c2a]">{title}</p>
        {subtitle && <p className="text-xs text-[#3f4940]">{subtitle}</p>}
      </div>
    </div>
  );
}
