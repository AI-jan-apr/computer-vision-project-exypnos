import type { Lesson } from "./lessonSchema";
import type { SceneInstance } from "./types";
import { getElementDef } from "./sceneBuilder";
import { assignSlotShells, orderedShellInstances } from "./shellSlots";

export type EvaluationUiState = "incomplete" | "correct" | "retry";

const RING_TOLERANCE = 0.55;

function worldTorusMajorRadius(lesson: Lesson, inst: SceneInstance): number {
  const def = getElementDef(lesson, inst.elementId);
  const geomR = 1;
  const s = inst.scale ?? def?.defaultScale ?? [1, 1, 1];
  return geomR * s[0];
}

function worldSphereRadius(lesson: Lesson, inst: SceneInstance): number {
  const def = getElementDef(lesson, inst.elementId);
  const geomR = 1;
  const s = inst.scale ?? def?.defaultScale ?? [1, 1, 1];
  return geomR * s[0];
}

function assignTorusRing(
  lesson: Lesson,
  instances: SceneInstance[],
  electrons: SceneInstance[],
): { counts: number[]; unassigned: number } {
  const shells = orderedShellInstances(lesson, instances);
  const n = shells.length;
  const counts = new Array(n).fill(0);
  let unassigned = 0;

  const radii = shells.map((s) => ({
    inst: s,
    cx: s.position[0],
    cz: s.position[2],
    R: worldTorusMajorRadius(lesson, s),
  }));

  for (const e of electrons) {
    const ex = e.position[0];
    const ez = e.position[2];
    let best = -1;
    let bestScore = Infinity;
    for (let j = 0; j < radii.length; j++) {
      const { cx, cz, R } = radii[j];
      const d = Math.hypot(ex - cx, ez - cz);
      const score = Math.abs(d - R);
      if (score < bestScore) {
        bestScore = score;
        best = j;
      }
    }
    if (best >= 0 && bestScore <= RING_TOLERANCE) counts[best]++;
    else unassigned++;
  }

  return { counts, unassigned };
}

function assignSphereZone(
  lesson: Lesson,
  instances: SceneInstance[],
  electrons: SceneInstance[],
): { counts: number[]; unassigned: number } {
  const shells = orderedShellInstances(lesson, instances);
  const factor =
    lesson.evaluation.sphereCaptureFactor ??
    (lesson.evaluation.correctAnswer.some((n) => n > 2) ? 1.15 : 0.95);
  const n = shells.length;
  const counts = new Array(n).fill(0);
  let unassigned = 0;

  const zones = shells.map((s) => ({
    cx: s.position[0],
    cz: s.position[2],
    cap: factor * worldSphereRadius(lesson, s),
  }));

  for (const e of electrons) {
    const ex = e.position[0];
    const ez = e.position[2];
    let best = -1;
    let bestD = Infinity;
    for (let j = 0; j < zones.length; j++) {
      const { cx, cz, cap } = zones[j];
      const d = Math.hypot(ex - cx, ez - cz);
      if (d <= cap && d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (best >= 0) counts[best]++;
    else unassigned++;
  }

  return { counts, unassigned };
}

function arraysEqual(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

export function computeElectronDistribution(
  lesson: Lesson,
  instances: SceneInstance[],
): { counts: number[]; unassigned: number; totalElectrons: number } {
  const ev = lesson.evaluation;
  const electrons = instances.filter((i) =>
    ev.electronElementIds.includes(i.elementId),
  );
  if (electrons.length === 0) {
    return {
      counts: lesson.evaluation.correctAnswer.map(() => 0),
      unassigned: 0,
      totalElectrons: 0,
    };
  }

  const { counts, unassigned } =
    ev.assignment === "slot_shells"
      ? assignSlotShells(lesson, instances)
      : ev.assignment === "sphere_zone"
        ? assignSphereZone(lesson, instances, electrons)
        : assignTorusRing(lesson, instances, electrons);

  return { counts, unassigned, totalElectrons: electrons.length };
}

export function evaluateLessonState(
  lesson: Lesson,
  instances: SceneInstance[],
): {
  state: EvaluationUiState;
  counts: number[];
  unassigned: number;
  totalElectrons: number;
  needed: number;
} {
  const needed = lesson.evaluation.correctAnswer.reduce((a, b) => a + b, 0);
  const { counts, unassigned, totalElectrons } = computeElectronDistribution(
    lesson,
    instances,
  );

  if (totalElectrons < needed) {
    return { state: "incomplete", counts, unassigned, totalElectrons, needed };
  }

  if (totalElectrons > needed) {
    return { state: "retry", counts, unassigned, totalElectrons, needed };
  }

  if (unassigned > 0) {
    return { state: "retry", counts, unassigned, totalElectrons, needed };
  }

  if (arraysEqual(counts, lesson.evaluation.correctAnswer)) {
    return { state: "correct", counts, unassigned, totalElectrons, needed };
  }

  return { state: "retry", counts, unassigned, totalElectrons, needed };
}
