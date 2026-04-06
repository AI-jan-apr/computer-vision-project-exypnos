"use client";

import { Hand, Loader2, MousePointer2, VideoOff } from "lucide-react";
import type { WorkspaceState } from "@/lib/sceneBuilder";
import { useWorkspaceStore } from "@/lib/sceneBuilder";

type GestureStatusBadgeProps = {
  mode: WorkspaceState["gestureMode"];
  lastGesture: string;
  selectedLabel: string | null;
};

export function GestureStatusBadge({
  mode,
  lastGesture,
  selectedLabel,
}: GestureStatusBadgeProps) {
  const useMouseOnly = useWorkspaceStore((s) => s.useMouseOnly);
  const requestHandMode = useWorkspaceStore((s) => s.requestHandMode);

  const trackingText =
    mode === "tracking"
      ? "تتبع اليد: يعمل"
      : mode === "idle"
        ? "تتبع اليد: جارٍ التجهيز…"
        : mode === "camera_denied"
          ? "تتبع اليد: غير متاح"
          : "تتبع اليد: متوقف";

  const controlText =
    mode === "fallback"
      ? "وضع التحكم: الماوس"
      : mode === "tracking" || mode === "idle"
        ? "وضع التحكم: اليد"
        : mode === "camera_denied"
          ? "وضع التحكم: الماوس (بديل)"
          : "وضع التحكم: —";

  const Icon =
    mode === "camera_denied"
      ? VideoOff
      : mode === "fallback"
        ? MousePointer2
        : mode === "idle"
          ? Loader2
          : Hand;

  const iconClass =
    mode === "idle"
      ? "h-4 w-4 animate-spin text-chem-accent"
      : "h-4 w-4 text-chem-accent";

  return (
    <div
      className="flex max-w-full flex-col gap-2 rounded-xl border border-lab-200 bg-white px-3 py-2 text-sm shadow-sm sm:max-w-none"
      role="region"
      aria-label="حالة التحكم"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lab-800">
        <Icon className={iconClass} aria-hidden />
        <span className="font-medium">{trackingText}</span>
        <span className="hidden text-lab-300 sm:inline" aria-hidden>
          ·
        </span>
        <span className="font-medium">{controlText}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {(mode === "tracking" || mode === "idle") && (
          <button
            type="button"
            onClick={useMouseOnly}
            className="rounded-lg border border-lab-200 bg-lab-50 px-2.5 py-1 text-xs font-medium text-lab-800 transition hover:bg-lab-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent"
          >
            التبديل إلى الماوس
          </button>
        )}
        {(mode === "fallback" || mode === "camera_denied") && (
          <button
            type="button"
            onClick={requestHandMode}
            className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-900 transition hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent"
          >
            التبديل إلى اليد
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1 border-t border-lab-100 pt-2 text-lab-600 sm:flex-row sm:flex-wrap sm:gap-x-4">
        <span>
          العنصر المحدد:{" "}
          <span className="font-semibold text-lab-900">
            {selectedLabel ?? "لا يوجد"}
          </span>
        </span>
        <span aria-live="polite">
          آخر إجراء:{" "}
          <span className="font-semibold text-lab-900">{lastGesture}</span>
        </span>
      </div>
    </div>
  );
}
