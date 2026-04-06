"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import React, { Component, useEffect, useMemo, useState } from "react";
import { LessonContentPanel } from "@/components/LessonContentPanel";
import { GestureStatusBadge } from "@/components/GestureStatusBadge";
import { safeParseLesson } from "@/lib/lessonSchema";
import {
  getElementDef,
  useWorkspaceStore,
} from "@/lib/sceneBuilder";
import { Tags } from "lucide-react";

const ScenePanel = dynamic(
  () =>
    import("@/components/ScenePanel").then((m) => ({ default: m.ScenePanel })),
  { ssr: false, loading: () => <ScenePanelSkeleton /> },
);

function ScenePanelSkeleton() {
  return (
    <div
      className="flex min-h-[400px] flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-lab-200 bg-gradient-to-b from-lab-50 to-white text-lab-600"
      role="status"
      aria-live="polite"
    >
      <span
        className="h-8 w-8 animate-spin rounded-full border-2 border-chem-accent border-t-transparent"
        aria-hidden
      />
      <span className="text-sm font-medium">جاري تحميل المحرك ثلاثي الأبعاد…</span>
    </div>
  );
}

type ErrorBoundaryProps = { children: React.ReactNode };
type ErrorBoundaryState = { error: Error | null };

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-lg font-semibold text-lab-900">
            حدث خطأ أثناء عرض الدرس.
          </p>
          <p className="max-w-md text-sm text-lab-600">
            يمكنك العودة للرئيسية وإعادة إنشاء الدرس.
          </p>
          <Link
            href="/"
            className="rounded-xl bg-chem-accent px-5 py-2.5 text-sm font-medium text-white shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            العودة للرئيسية
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function LessonWorkspacePage() {
  const lesson = useWorkspaceStore((s) => s.lesson);
  const instances = useWorkspaceStore((s) => s.instances);
  const selectedId = useWorkspaceStore((s) => s.selectedInstanceId);
  const resetSceneFromLesson = useWorkspaceStore((s) => s.resetSceneFromLesson);
  const setLesson = useWorkspaceStore((s) => s.setLesson);
  const removeSelected = useWorkspaceStore((s) => s.removeSelected);
  const gestureMode = useWorkspaceStore((s) => s.gestureMode);
  const lastGesture = useWorkspaceStore((s) => s.lastGestureLabel);
  const sceneLabelsVisible = useWorkspaceStore((s) => s.sceneLabelsVisible);
  const toggleSceneLabels = useWorkspaceStore((s) => s.toggleSceneLabels);

  const [hydrated, setHydrated] = useState(false);
  const [cacheError, setCacheError] = useState<string | null>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const raw = sessionStorage.getItem("chem_lesson_cache");
    if (!raw) {
      setLesson(null);
      setCacheError(null);
      return;
    }
    try {
      const data = JSON.parse(raw) as unknown;
      const parsed = safeParseLesson(data);
      if (!parsed.success) {
        setCacheError(
          "بيانات الدرس المخزّنة غير صالحة أو قديمة. أنشئ درسًا جديدًا من الصفحة الرئيسية.",
        );
        setLesson(null);
        sessionStorage.removeItem("chem_lesson_cache");
        return;
      }
      setCacheError(null);
      resetSceneFromLesson(parsed.data);
      useWorkspaceStore.getState().setGestureMode("idle");
      useWorkspaceStore.getState().setCameraError(null);
    } catch {
      setCacheError("تعذّر قراءة الدرس المحفوظ.");
      setLesson(null);
      sessionStorage.removeItem("chem_lesson_cache");
    }
  }, [hydrated, resetSceneFromLesson, setLesson]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const el = e.target as HTMLElement | null;
      if (!el) return;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable) return;
      e.preventDefault();
      removeSelected();
      useWorkspaceStore.getState().setLastGestureLabel("حذف باللوحة");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [removeSelected]);

  const selectedLabel = useMemo(() => {
    if (!lesson || !selectedId) return null;
    const inst = instances.find((i) => i.instanceId === selectedId);
    if (!inst) return null;
    const def = getElementDef(lesson, inst.elementId);
    return def?.label ?? def?.name ?? null;
  }, [lesson, selectedId, instances]);

  if (!hydrated) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-lab-50 text-lab-600"
        role="status"
        aria-live="polite"
      >
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-chem-accent border-t-transparent"
          aria-hidden
        />
        <span className="text-sm">جاري التحميل…</span>
      </div>
    );
  }

  if (cacheError) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-4 text-center">
        <p className="text-lab-800 leading-relaxed">{cacheError}</p>
        <Link
          href="/"
          className="rounded-xl bg-chem-accent px-6 py-3 text-sm font-semibold text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent focus-visible:ring-offset-2"
        >
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-4 text-center">
        <p className="text-lab-800 leading-relaxed">
          لا يوجد درس محمّل. ابدأ من الصفحة الرئيسية لإنشاء درسًا جديد أو اختر
          أحد الدروس الجاهزة.
        </p>
        <Link
          href="/"
          className="rounded-xl bg-chem-accent px-6 py-3 text-sm font-semibold text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent focus-visible:ring-offset-2"
        >
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-lab-50" id="lesson-workspace">
        <a href="#lesson-workspace" className="skip-link">
          تخطي إلى مساحة الدرس
        </a>
        <header className="sticky top-0 z-20 border-b border-lab-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <Link
                href="/"
                className="shrink-0 text-sm font-semibold text-chem-deep transition hover:text-chem-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent rounded"
              >
                رجوع للرئيسية
              </Link>
              <span className="hidden h-4 w-px bg-lab-200 sm:block" aria-hidden />
              <h1 className="min-w-0 truncate text-lg font-bold text-lab-900 md:text-xl">
                {lesson.title}
              </h1>
              {lesson.topic && (
                <span className="hidden text-sm text-lab-500 sm:inline">
                  · {lesson.topic}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSceneLabels()}
                aria-pressed={sceneLabelsVisible}
                aria-label={
                  sceneLabelsVisible
                    ? "إخفاء أسماء العناصر فوق المشهد"
                    : "إظهار أسماء العناصر فوق المشهد"
                }
                title={
                  sceneLabelsVisible
                    ? "إخفاء التسميات فوق الأجسام"
                    : "إظهار التسميات فوق الأجسام"
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent ${
                  sceneLabelsVisible
                    ? "border-teal-200 bg-teal-50 text-teal-900"
                    : "border-lab-200 bg-white text-lab-700 hover:bg-lab-50"
                }`}
              >
                <Tags className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="hidden sm:inline">أسماء المشهد</span>
              </button>
              <GestureStatusBadge
                mode={gestureMode}
                lastGesture={lastGesture}
                selectedLabel={selectedLabel}
              />
            </div>
          </div>
        </header>

        <main
          className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 lg:flex-row lg:items-stretch"
          aria-label="المشهد التفاعلي وحلقة التعلم"
        >
          {/* مع dir=rtl يظهر العمود الأول يمينًا: الفكرة، المهمة، الحالة فقط */}
          <aside className="flex w-full shrink-0 flex-col lg:w-[min(100%,380px)]">
            <LessonContentPanel lesson={lesson} />
          </aside>
          <div className="min-h-[min(58vh,560px)] min-w-0 flex-1">
            <ScenePanel />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}
