"use client";

import { useMemo } from "react";
import type { Lesson } from "@/lib/lessonSchema";
import { evaluateLessonState } from "@/lib/evaluateLesson";
import { useWorkspaceStore } from "@/lib/sceneBuilder";
import { Lightbulb, ListChecks, Gauge, HelpCircle } from "lucide-react";

const STATUS_TEXT = {
  incomplete: "لم تكتمل الإجابة بعد",
  correct: "إجابة صحيحة ✅",
  retry: "حاول مرة أخرى ❌",
} as const;

function EmptyState() {
  return (
    <div
      className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-lab-300 bg-lab-50/50 p-8 text-center text-lab-600"
      role="status"
    >
      لا يوجد درس نشط.
    </div>
  );
}

type LessonContentPanelProps = {
  lesson: Lesson | null;
};

export function LessonContentPanel({ lesson }: LessonContentPanelProps) {
  const instances = useWorkspaceStore((s) => s.instances);

  const result = useMemo(() => {
    if (!lesson) return null;
    return evaluateLessonState(lesson, instances);
  }, [lesson, instances]);

  if (!lesson) {
    return <EmptyState />;
  }

  const state = result?.state ?? "incomplete";
  const distStr = result ? `[${result.counts.join(", ")}]` : "[—]";

  return (
    <div className="flex h-full flex-col gap-4" aria-label="الدرس">
      <section
        className="rounded-2xl border border-teal-100 bg-gradient-to-br from-white to-teal-50/40 p-5 shadow-sm ring-1 ring-black/[0.03]"
        aria-labelledby="concept-heading"
      >
        <div className="mb-3 flex items-center gap-2 text-chem-deep">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100/80">
            <Lightbulb className="h-4 w-4" aria-hidden />
          </span>
          <h2 id="concept-heading" className="text-sm font-bold text-lab-900">
            الفكرة
          </h2>
        </div>
        <p className="text-[15px] font-medium leading-[1.85] text-lab-900">
          {lesson.concept.text}
        </p>
      </section>

      <section
        className="rounded-2xl border border-lab-200 bg-white p-5 shadow-sm ring-1 ring-black/[0.03]"
        aria-labelledby="task-heading"
      >
        <div className="mb-3 flex items-center gap-2 text-chem-deep">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lab-100">
            <ListChecks className="h-4 w-4" aria-hidden />
          </span>
          <h2 id="task-heading" className="text-sm font-bold text-lab-900">
            المطلوب منك
          </h2>
        </div>
        <p className="text-[15px] font-semibold leading-[1.85] text-lab-900">
          {lesson.task.instruction}
        </p>

        {lesson.hint && (
          <div
            className="mt-4 rounded-xl border border-sky-100 bg-sky-50/70 px-4 py-3"
            aria-labelledby="hint-heading"
          >
            <div className="mb-1 flex items-center gap-2 text-sky-900">
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden />
              <h3 id="hint-heading" className="text-xs font-bold">
                مساعدة سريعة
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-sky-950/90">
              {lesson.hint}
            </p>
          </div>
        )}
      </section>

      <section
        className="rounded-2xl border border-lab-200 bg-gradient-to-b from-lab-50/80 to-white p-5 shadow-sm ring-1 ring-black/[0.03]"
        aria-labelledby="status-heading"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="mb-3 flex items-center gap-2 text-chem-deep">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50">
            <Gauge className="h-4 w-4" aria-hidden />
          </span>
          <h2 id="status-heading" className="text-sm font-bold text-lab-900">
            النتيجة
          </h2>
        </div>
        <p
          className={`text-lg font-bold ${
            state === "correct"
              ? "text-emerald-700"
              : state === "retry"
                ? "text-red-700"
                : "text-lab-700"
          }`}
        >
          {STATUS_TEXT[state]}
        </p>
        {result && (
          <>
            <p className="mt-2 text-sm leading-relaxed text-lab-600">
              التوزيع الحالي {distStr} — المطلوب{" "}
              <span className="font-mono text-lab-900">
                [{lesson.evaluation.correctAnswer.join(", ")}]
              </span>
              {result.totalElectrons > 0 && (
                <span className="text-lab-500">
                  {" "}
                  · جسيمات العدّ: {result.totalElectrons} من أصل {result.needed}
                </span>
              )}
            </p>
            {result.totalElectrons > result.needed && (
              <p className="mt-2 text-sm font-medium leading-relaxed text-amber-900">
                يوجد إلكترون (أو أكثر) زائد في المشهد: العدد الكلي {result.totalElectrons} والمطلوب {result.needed} فقط. اختر الإلكترون الزائد واحذفه (مفتاح الحذف أو الإيماءة).
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
