import { z } from "zod";

const primitiveSchema = z.enum([
  "sphere",
  "cube",
  "torus",
  "cylinder",
  "plane",
]);

const lessonElementSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.string(),
  primitive: primitiveSchema,
  label: z.string(),
  colorHint: z.string().optional(),
  interactions: z.array(z.string()),
  defaultScale: z.tuple([z.number(), z.number(), z.number()]).optional(),
});

const sceneSetupSchema = z.object({
  environment: z.enum(["lab", "abstract", "classroom"]),
  cameraMode: z.enum(["orbit", "fixed"]),
  startingObjects: z.array(z.string()),
});

const conceptSchema = z.object({
  text: z.string().max(500),
});

const taskSchema = z.object({
  instruction: z.string().max(800),
  /** Target electron counts per shell/zone (inner → outer), mirrors evaluation. */
  targetConfiguration: z.array(z.number().int().min(0)),
});

const evaluationSchema = z.object({
  correctAnswer: z.array(z.number().int().min(0)),
  shellElementIds: z.array(z.string()),
  electronElementIds: z.array(z.string()).min(1),
  assignment: z
    .enum(["torus_ring", "sphere_zone", "slot_shells"])
    .default("torus_ring"),
  sphereCaptureFactor: z.number().min(0.15).max(3).optional(),
  /** Per-shell slot counts (Bohr-style); required when assignment is slot_shells. */
  shellSlotCapacities: z.array(z.number().int().min(1).max(32)).optional(),
});

export const lessonSchema = z
  .object({
    title: z.string(),
    topic: z.string().optional(),
    concept: conceptSchema,
    task: taskSchema,
    elements: z.array(lessonElementSchema),
    sceneSetup: sceneSetupSchema,
    evaluation: evaluationSchema,
    /** Short optional tip shown under the task (not in the element strip). */
    hint: z.string().max(400).optional(),
  })
  .refine(
    (d) => d.task.targetConfiguration.length === d.evaluation.correctAnswer.length,
    { message: "task.targetConfiguration length must match evaluation.correctAnswer" },
  )
  .refine(
    (d) => d.evaluation.shellElementIds.length === d.evaluation.correctAnswer.length,
    { message: "shellElementIds length must match correctAnswer" },
  )
  .refine(
    (d) => {
      if (d.evaluation.assignment !== "slot_shells") return true;
      const caps = d.evaluation.shellSlotCapacities;
      return (
        !!caps &&
        caps.length === d.evaluation.shellElementIds.length &&
        caps.every((c, i) => c >= (d.evaluation.correctAnswer[i] ?? 0))
      );
    },
    {
      message:
        "slot_shells requires shellSlotCapacities matching shells, each ≥ corresponding correctAnswer",
    },
  );

export type Lesson = z.infer<typeof lessonSchema>;
export type LessonElement = z.infer<typeof lessonElementSchema>;
export type PrimitiveKind = z.infer<typeof primitiveSchema>;

export function parseLesson(data: unknown): Lesson {
  return lessonSchema.parse(data);
}

export function safeParseLesson(data: unknown) {
  return lessonSchema.safeParse(data);
}
