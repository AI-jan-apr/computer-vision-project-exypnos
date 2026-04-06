import { parseLesson, type Lesson } from "./lessonSchema";
import {
  ALL_MOCK_LESSONS,
  MOCK_LESSON_ACIDS_BASES,
  MOCK_LESSON_ATOMIC,
  MOCK_LESSON_BONDING,
  MOCK_LESSON_ELECTRON_CONFIG,
} from "./mockLessons";

/** Future LLM: output must satisfy lessonSchema (concept, task, evaluation, elements, sceneSetup). */
export const TEACHER_SYSTEM_PROMPT = `
أنت مساعد كيمياء للطلاب في السعودية.
أعد درسًا تفاعليًا بصيغة JSON فقط، بالهيكل التالي:
- title, topic (اختياري)
- concept: { "text": "سطر أو سطران فقط" }
- task: { "instruction": "تعليمات واضحة للمشهد", "targetConfiguration": [أعداد صحيحة لكل غلاف/منطقة] }
- hint (اختياري): جملة قصيرة واحدة تساعد الطالب دون شرح طويل
- elements: مصفوفة عناصر ثلاثية (id, name, kind, primitive, label, colorHint?, interactions, defaultScale?)
- sceneSetup: { environment, cameraMode, startingObjects }
- evaluation: {
    "correctAnswer": نفس أبعاد targetConfiguration,
    "shellElementIds": ترتيب من الداخل للخارج أو منطقة لكل رقم,
    "electronElementIds": معرفات الجسيمات التي تُحسب (مثل إلكترونات),
    "assignment": "torus_ring" | "sphere_zone" | "slot_shells",
    "shellSlotCapacities": مصفوفة أعداد (سعة كل غلاف بالإلكترونات) مطلوبة عند slot_shells وطولها يساوي shellElementIds،
    "sphereCaptureFactor": رقم اختياري لنمط sphere_zone
  }
لا تكتب فقرات نظرية طويلة؛ ركّز على ما يفعله الطالب في المشهد.
`.trim();

export type LessonRequestBody = {
  prompt: string;
  lessonId?: string;
};

const KEYWORDS: { keys: string[]; lesson: Lesson }[] = [
  { keys: ["atomic", "atom", "ذرة", "نواة", "بروتون"], lesson: MOCK_LESSON_ATOMIC },
  {
    keys: ["electron", "shell", "configuration", "إلكترون", "غلاف", "ترتيب"],
    lesson: MOCK_LESSON_ELECTRON_CONFIG,
  },
  { keys: ["bond", "ionic", "covalent", "رابطة", "أيون", "تساهم"], lesson: MOCK_LESSON_BONDING },
  { keys: ["acid", "base", "ph", "حمض", "قاعدة"], lesson: MOCK_LESSON_ACIDS_BASES },
];

function normalize(s: string) {
  return s.trim().toLowerCase();
}

export function resolveMockLesson(body: LessonRequestBody): Lesson {
  if (body.lessonId) {
    const map: Record<string, Lesson> = {
      atomic: MOCK_LESSON_ATOMIC,
      electrons: MOCK_LESSON_ELECTRON_CONFIG,
      bonding: MOCK_LESSON_BONDING,
      acids: MOCK_LESSON_ACIDS_BASES,
    };
    const hit = map[body.lessonId];
    if (hit) return parseLesson(hit);
  }

  const p = normalize(body.prompt || "");
  for (const row of KEYWORDS) {
    if (row.keys.some((k) => p.includes(normalize(k)))) {
      return parseLesson(row.lesson);
    }
  }

  let h = 0;
  for (let i = 0; i < p.length; i++) h = (h + p.charCodeAt(i) * (i + 1)) % 997;
  return parseLesson(ALL_MOCK_LESSONS[h % ALL_MOCK_LESSONS.length]);
}

export function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
