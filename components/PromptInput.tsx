"use client";

import { Sparkles } from "lucide-react";

export const EXAMPLE_PROMPTS = [
  "اشرح بنية الذرة والنواة للصف الثاني ثانوي",
  "كيف أرتب الإلكترونات في الأغلفة لعنصر خفيف؟",
  "ما الفرق بين الرابطة الأيونية والتساهمية؟",
  "ما علاقة pH بالأحماض والقواعد في المختبر؟",
];

type ExamplePromptChipsProps = {
  onPick: (text: string) => void;
  disabled?: boolean;
};

function ExamplePromptChips({ onPick, disabled }: ExamplePromptChipsProps) {
  return (
    <div
      className="flex flex-wrap justify-center gap-2 pt-1"
      role="group"
      aria-label="أمثلة أسئلة سريعة"
    >
      {EXAMPLE_PROMPTS.map((p) => (
        <button
          key={p}
          type="button"
          disabled={disabled}
          onClick={() => onPick(p)}
          className="max-w-full rounded-full border border-lab-200 bg-white/95 px-3 py-2 text-right text-sm leading-snug text-lab-800 shadow-sm transition hover:border-chem-accent hover:text-chem-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent disabled:opacity-50"
        >
          {p}
        </button>
      ))}
    </div>
  );
}

type PromptInputProps = {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

export function PromptInput({
  value,
  onChange,
  onSubmit,
  disabled,
}: PromptInputProps) {
  return (
    <div className="w-full max-w-2xl space-y-4">
      <label htmlFor="lesson-prompt" className="sr-only">
        موضوع الدرس أو السؤال
      </label>
      <div className="relative overflow-hidden rounded-2xl border border-lab-200 bg-white shadow-panel ring-1 ring-black/[0.03]">
        <textarea
          id="lesson-prompt"
          dir="rtl"
          className="min-h-[128px] w-full resize-y bg-transparent px-4 py-4 pr-14 text-base text-lab-900 placeholder:text-lab-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-chem-accent/35"
          placeholder="اكتب موضوع الدرس أو سؤالك للمعلّم الافتراضي…"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              onSubmit();
            }
          }}
        />
        <Sparkles
          className="pointer-events-none absolute right-4 top-4 h-5 w-5 text-chem-accent/75"
          aria-hidden
        />
      </div>
      <ExamplePromptChips
        onPick={(t) => onChange(t)}
        disabled={disabled}
      />
      <div className="flex justify-center">
        <button
          type="button"
          disabled={disabled || !value.trim()}
          onClick={onSubmit}
          aria-busy={disabled}
          className="min-w-[200px] rounded-xl bg-chem-accent px-10 py-3.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition hover:bg-chem-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-lab-300 disabled:shadow-none"
        >
          إنشاء الدرس
        </button>
      </div>
      <p className="text-center text-xs text-lab-500">
        اختصار لوحة المفاتيح:{" "}
        <kbd className="rounded border border-lab-200 bg-lab-50 px-1.5 py-0.5 font-mono text-[10px]">
          Ctrl
        </kbd>{" "}
        +{" "}
        <kbd className="rounded border border-lab-200 bg-lab-50 px-1.5 py-0.5 font-mono text-[10px]">
          Enter
        </kbd>{" "}
        لإرسال الطلب
      </p>
    </div>
  );
}
