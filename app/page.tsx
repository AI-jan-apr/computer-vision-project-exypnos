"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Atom, FlaskConical, Link2, Orbit, AlertCircle } from "lucide-react";
import { PromptInput } from "@/components/PromptInput";
import { LoadingOverlay } from "@/components/LoadingOverlay";

const SHORTCUTS = [
  {
    id: "atomic" as const,
    title: "البنية الذرية",
    desc: "نواة، بروتونات، نيوترونات، إلكترونات",
    icon: Atom,
  },
  {
    id: "electrons" as const,
    title: "ترتيب الإلكترونات",
    desc: "أغلفة، مستويات طاقة، أمثلة بسيطة",
    icon: Orbit,
  },
  {
    id: "bonding" as const,
    title: "الألفة والروابط",
    desc: "أيوني وتساهمي، إلكترونات التكافؤ",
    icon: Link2,
  },
  {
    id: "acids" as const,
    title: "الأحماض والقواعد",
    desc: "pH، مؤشرات، تجارب مخبرية",
    icon: FlaskConical,
  },
];

export default function HomePage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const runPipeline = useCallback(
    async (opts: { prompt: string; lessonId?: string }) => {
      setFetchError(null);
      setBusy(true);
      setStage(0);
      const timers = [0, 900, 1800, 2600].map((t, i) =>
        window.setTimeout(() => setStage(i), t),
      );
      try {
        sessionStorage.setItem("chem_prompt", opts.prompt);
        sessionStorage.setItem("chem_lessonId", opts.lessonId ?? "");
        const res = await fetch("/api/lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: opts.prompt,
            lessonId: opts.lessonId,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            typeof payload?.error === "string"
              ? payload.error
              : "تعذّر إنشاء الدرس.";
          throw new Error(msg);
        }
        sessionStorage.setItem("chem_lesson_cache", JSON.stringify(payload));
        timers.forEach(clearTimeout);
        setBusy(false);
        router.push("/lesson");
      } catch (e) {
        timers.forEach(clearTimeout);
        setBusy(false);
        setFetchError(
          e instanceof Error ? e.message : "حدث خطأ غير متوقع. حاول مرة أخرى.",
        );
      }
    },
    [router],
  );

  return (
    <main className="min-h-screen chem-grid-bg" id="main-content">
      <a href="#main-content" className="skip-link">
        تخطي إلى المحتوى
      </a>
      <LoadingOverlay open={busy} stageIndex={stage} />

      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 pb-20 pt-12 sm:pt-16">
        <header className="mb-10 text-center sm:mb-14">
          <div className="mx-auto mb-5 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-white/90 px-4 py-1.5 text-xs font-semibold text-chem-deep shadow-sm backdrop-blur">
              <span
                className="h-2 w-2 rounded-full bg-chem-accent"
                aria-hidden
              />
              منصة تعليمية — كيمياء ثلاثية الأبعاد
            </span>
          </div>
          <h1 className="bg-gradient-to-l from-lab-900 via-lab-800 to-teal-800 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent md:text-5xl lg:text-[3.15rem]">
            كيمياء تفاعلية
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-lab-700 ar-content md:text-lg">
            دروس منظّمة بصيغة مهيكلة، مشهد تفاعلي، ودعم إيماءات اليد مع بديل
            كامل بالماوس — جاهز للربط لاحقًا مع نماذج لغوية حقيقية.
          </p>
        </header>

        {fetchError && (
          <div
            role="alert"
            className="mx-auto mb-8 flex max-w-2xl items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-sm"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div className="flex-1 text-right">
              <p className="font-semibold">لم يكتمل الطلب</p>
              <p className="mt-1 leading-relaxed">{fetchError}</p>
              <button
                type="button"
                onClick={() => setFetchError(null)}
                className="mt-2 text-xs font-medium text-red-800 underline underline-offset-2 hover:text-red-950"
              >
                إغلاق التنبيه
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col items-center gap-12">
          <PromptInput
            value={prompt}
            onChange={setPrompt}
            disabled={busy}
            onSubmit={() => runPipeline({ prompt })}
          />

          <section className="w-full max-w-4xl" aria-labelledby="shortcuts-heading">
            <h2
              id="shortcuts-heading"
              className="mb-5 text-center text-sm font-bold text-lab-700"
            >
              دروس جاهزة — تعمل فورًا بدون إعداد
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {SHORTCUTS.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runPipeline({ prompt: s.title, lessonId: s.id })
                    }
                    className="group flex items-start gap-4 rounded-2xl border border-lab-200/90 bg-white/95 p-5 text-right shadow-sm ring-1 ring-black/[0.02] transition hover:-translate-y-0.5 hover:border-chem-accent/50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent disabled:translate-y-0 disabled:opacity-50"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-lab-100 text-chem-deep ring-1 ring-teal-100 transition group-hover:from-teal-100 group-hover:to-teal-50">
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-lg font-bold text-lab-900">
                        {s.title}
                      </span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-lab-600">
                        {s.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <p className="max-w-lg text-center text-xs leading-relaxed text-lab-500">
            عند فتح مساحة الدرس، يُطلب الإذن للكاميرا لمعالجة الإيماءات محليًا في
            المتصفح فقط. يمكنك الإيقاف والاعتماد على الماوس في أي وقت.
          </p>

          <Link
            href="/lesson"
            className="text-sm font-medium text-chem-deep underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent rounded"
            prefetch={false}
          >
            فتح مساحة الدرس مباشرة (يتطلب درسًا مُحمّلًا مسبقًا)
          </Link>
        </div>
      </div>
    </main>
  );
}
