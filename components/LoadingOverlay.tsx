"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";

const STAGES = [
  "تحليل طلب الدرس…",
  "هيكلة المحتوى الكيميائي…",
  "تجهيز العناصر التفاعلية…",
  "بناء المشهد ثلاثي الأبعاد…",
] as const;

type LoadingOverlayProps = {
  open: boolean;
  stageIndex: number;
};

export function LoadingOverlay({ open, stageIndex }: LoadingOverlayProps) {
  const reduceMotion = useReducedMotion();
  const safeIndex = Math.min(
    Math.max(stageIndex, 0),
    STAGES.length - 1,
  );

  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.22 };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-lab-900/40 backdrop-blur-sm"
          initial={{ opacity: reduceMotion ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: reduceMotion ? 1 : 0 }}
          transition={transition}
        >
          <motion.div
            role="status"
            aria-live="polite"
            aria-busy="true"
            aria-label="جاري تجهيز الدرس"
            initial={
              reduceMotion ? false : { scale: 0.97, opacity: 0 }
            }
            animate={{ scale: 1, opacity: 1 }}
            exit={reduceMotion ? undefined : { scale: 0.97, opacity: 0 }}
            transition={transition}
            className="mx-4 w-full max-w-md rounded-2xl border border-lab-200 bg-white p-8 shadow-panel"
          >
            <div className="flex items-center gap-3 text-chem-deep">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
              <span className="text-lg font-semibold">جاري تجهيز الدرس</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-lab-700 ar-content">
              {STAGES[safeIndex]}
            </p>
            <div className="mt-6 flex gap-1" aria-hidden>
              {STAGES.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i <= safeIndex ? "bg-chem-accent" : "bg-lab-200"
                  }`}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
