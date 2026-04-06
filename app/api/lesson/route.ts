import { NextResponse } from "next/server";
import { z } from "zod";
import { safeParseLesson } from "@/lib/lessonSchema";
import { delay, resolveMockLesson } from "@/lib/mockLessonGenerator";

const bodySchema = z.object({
  prompt: z.string().max(4000).default(""),
  lessonId: z
    .enum(["atomic", "electrons", "bonding", "acids"])
    .optional(),
});

/**
 * Mock pipeline: validates body → simulates latency → structured lesson JSON.
 * Replace with LLM + asset pipeline; always validate with safeParseLesson before respond.
 */
export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "طلب غير صالح", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    await delay(650 + Math.floor(Math.random() * 550));

    const lesson = resolveMockLesson({
      prompt: parsed.data.prompt,
      lessonId: parsed.data.lessonId,
    });

    const validated = safeParseLesson(lesson);
    if (!validated.success) {
      console.error("Mock lesson failed schema:", validated.error.flatten());
      return NextResponse.json(
        { error: "بيانات الدرس الداخلية غير متسقة مع المخطط" },
        { status: 500 },
      );
    }

    return NextResponse.json(validated.data);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "فشل إنشاء الدرس مؤقتًا" },
      { status: 500 },
    );
  }
}
