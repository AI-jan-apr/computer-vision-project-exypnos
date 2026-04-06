import type { Lesson } from "./lessonSchema";
import type { SceneInstance } from "./types";

/** World Y for electrons and slot markers (matches ScenePanel GROUND_Y). */
export const ELECTRON_SLOT_Y = 0.35;

/** Electron counts as "in slot" if within this xz distance of a slot center. */
export const SLOT_MATCH_EPS = 0.14;

/** Snap only if finger release is within this xz distance of a vacant slot. */
export const SNAP_MAX_DIST = 0.62;

function worldTorusMajorRadius(lesson: Lesson, inst: SceneInstance): number {
  const def = lesson.elements.find((e) => e.id === inst.elementId);
  const geomR = 1;
  const s = inst.scale ?? def?.defaultScale ?? [1, 1, 1];
  return geomR * s[0];
}

function distXZ(
  a: [number, number, number],
  b: { x: number; z: number },
) {
  const dx = a[0] - b.x;
  const dz = a[2] - b.z;
  return Math.hypot(dx, dz);
}

/** One instance per shell id (inner → outer when several share the same center). */
export function orderedShellInstances(
  lesson: Lesson,
  instances: SceneInstance[],
): SceneInstance[] {
  const out: SceneInstance[] = [];
  for (const sid of lesson.evaluation.shellElementIds) {
    const matches = instances.filter((i) => i.elementId === sid);
    if (matches.length === 0) continue;
    if (matches.length === 1) {
      out.push(matches[0]);
      continue;
    }
    matches.sort(
      (a, b) => worldTorusMajorRadius(lesson, a) - worldTorusMajorRadius(lesson, b),
    );
    out.push(matches[0]);
  }
  return out;
}

export type SlotRef = { shellIndex: number; slotIndex: number; x: number; z: number };

export function enumerateSlots(
  lesson: Lesson,
  instances: SceneInstance[],
): SlotRef[] {
  const ev = lesson.evaluation;
  if (ev.assignment !== "slot_shells" || !ev.shellSlotCapacities) return [];
  const shells = orderedShellInstances(lesson, instances);
  const out: SlotRef[] = [];
  for (let si = 0; si < ev.shellElementIds.length; si++) {
    const inst = shells[si];
    if (!inst) continue;
    const cap = ev.shellSlotCapacities[si] ?? 0;
    const R = worldTorusMajorRadius(lesson, inst);
    const cx = inst.position[0];
    const cz = inst.position[2];
    for (let k = 0; k < cap; k++) {
      const theta = (k / cap) * Math.PI * 2 + Math.PI / cap;
      out.push({
        shellIndex: si,
        slotIndex: k,
        x: cx + R * Math.cos(theta),
        z: cz + R * Math.sin(theta),
      });
    }
  }
  return out;
}

function electronInstances(lesson: Lesson, instances: SceneInstance[]) {
  const ids = lesson.evaluation.electronElementIds;
  return instances.filter((i) => ids.includes(i.elementId));
}

/** Nearest slot to a point; distance in xz. */
export function nearestSlot(
  lesson: Lesson,
  instances: SceneInstance[],
  xz: { x: number; z: number },
): { ref: SlotRef; d: number } | null {
  const slots = enumerateSlots(lesson, instances);
  if (slots.length === 0) return null;
  let best: SlotRef | null = null;
  let bestD = Infinity;
  for (const s of slots) {
    const d = Math.hypot(xz.x - s.x, xz.z - s.z);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best ? { ref: best, d: bestD } : null;
}

/**
 * Which slot (if any) this electron occupies — nearest within tolerance.
 */
export function slotForElectronPosition(
  lesson: Lesson,
  instances: SceneInstance[],
  inst: SceneInstance,
): SlotRef | null {
  const hit = nearestSlot(lesson, instances, {
    x: inst.position[0],
    z: inst.position[2],
  });
  if (!hit || hit.d > SLOT_MATCH_EPS) return null;
  return hit.ref;
}

/**
 * Assign electrons to shells by nearest slot; each slot can serve at most one electron (greedy by distance).
 */
export function assignSlotShells(
  lesson: Lesson,
  instances: SceneInstance[],
): { counts: number[]; unassigned: number } {
  const ev = lesson.evaluation;
  const n = ev.shellElementIds.length;
  const counts = new Array(n).fill(0);
  const electrons = electronInstances(lesson, instances);
  const slots = enumerateSlots(lesson, instances);
  if (slots.length === 0) {
    return { counts, unassigned: electrons.length };
  }

  type Pair = { e: SceneInstance; s: SlotRef; d: number };
  const pairs: Pair[] = [];
  for (const e of electrons) {
    for (const s of slots) {
      const d = distXZ(e.position, { x: s.x, z: s.z });
      pairs.push({ e, s, d });
    }
  }
  pairs.sort((a, b) => a.d - b.d);

  const usedElectrons = new Set<string>();
  const usedSlots = new Set<string>();

  for (const { e, s, d } of pairs) {
    if (usedElectrons.has(e.instanceId)) continue;
    const sk = `${s.shellIndex}:${s.slotIndex}`;
    if (usedSlots.has(sk)) continue;
    if (d > SLOT_MATCH_EPS) continue;
    usedElectrons.add(e.instanceId);
    usedSlots.add(sk);
    counts[s.shellIndex]++;
  }

  const unassigned = electrons.length - usedElectrons.size;
  return { counts, unassigned };
}

/**
 * Vacant slot nearest to xz for snapping `instanceId` (electron).
 */
export function computeSnapPositionForElectron(
  lesson: Lesson,
  instances: SceneInstance[],
  electronInstanceId: string,
  xz: { x: number; z: number },
): [number, number, number] | null {
  const ev = lesson.evaluation;
  if (ev.assignment !== "slot_shells") return null;
  const me = instances.find((i) => i.instanceId === electronInstanceId);
  if (!me || !ev.electronElementIds.includes(me.elementId)) return null;

  const slots = enumerateSlots(lesson, instances);
  if (slots.length === 0) return null;

  const used = new Set<string>();
  for (const e of electronInstances(lesson, instances)) {
    if (e.instanceId === electronInstanceId) continue;
    const ref = slotForElectronPosition(lesson, instances, e);
    if (ref) used.add(`${ref.shellIndex}:${ref.slotIndex}`);
  }

  let best: SlotRef | null = null;
  let bestD = Infinity;
  for (const s of slots) {
    const sk = `${s.shellIndex}:${s.slotIndex}`;
    if (used.has(sk)) continue;
    const d = Math.hypot(xz.x - s.x, xz.z - s.z);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  if (!best || bestD > SNAP_MAX_DIST) return null;
  return [best.x, ELECTRON_SLOT_Y, best.z];
}
