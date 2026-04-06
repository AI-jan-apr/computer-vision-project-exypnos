import { create } from "zustand";
import type { Lesson, LessonElement } from "./lessonSchema";
import type { GestureMode, SceneInstance } from "./types";
import { computeSnapPositionForElectron } from "./shellSlots";

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id_${Math.random().toString(36).slice(2, 11)}`;
}

function colorFromHint(hint?: string): string {
  if (hint?.startsWith("#")) return hint;
  const map: Record<string, string> = {
    red: "#dc2626",
    blue: "#2563eb",
    green: "#16a34a",
    gray: "#64748b",
    yellow: "#ca8a04",
  };
  if (hint && map[hint]) return map[hint];
  return "#64748b";
}

export function resolveElementColor(el: LessonElement): string {
  return colorFromHint(el.colorHint);
}

const PRESET_POSITIONS: [number, number, number][] = [
  [0, 0.2, 0],
  [1.1, 0.3, 0.2],
  [-1, 0.25, 0.3],
  [0.4, 0.5, -0.9],
  [-0.5, 0.35, 1],
  [1.3, 0.2, -0.6],
];

/** Drop unknown `startingObjects` ids so scene always matches schema elements. */
export function buildInitialInstances(lesson: Lesson): SceneInstance[] {
  const byId = new Map(lesson.elements.map((e) => [e.id, e]));
  const instances: SceneInstance[] = [];
  let i = 0;
  const slotShells = lesson.evaluation.assignment === "slot_shells";
  const shellIds = new Set(lesson.evaluation.shellElementIds);

  for (const elId of lesson.sceneSetup.startingObjects) {
    const def = byId.get(elId);
    if (!def) continue;
    let pos: [number, number, number];
    if (slotShells && shellIds.has(elId)) {
      pos = [0, 0.22, 0];
    } else if (slotShells && def.kind === "core_object") {
      pos = [0, 0.16, 0];
    } else {
      pos = [...PRESET_POSITIONS[i % PRESET_POSITIONS.length]] as [
        number,
        number,
        number,
      ];
    }
    i++;
    instances.push({
      instanceId: newId(),
      elementId: elId,
      position: pos,
      rotation: def.primitive === "torus" ? [Math.PI / 2, 0, 0] : [0, 0, 0],
      scale: def.defaultScale,
      source: "preset",
    });
  }
  return instances;
}

/** Stable spawn offset from element id + count (no random jump cuts). */
function spawnOffsetFor(elementId: string, count: number): [number, number, number] {
  let h = 0;
  for (let j = 0; j < elementId.length; j++) {
    h = (h * 31 + elementId.charCodeAt(j) + count * 17) % 997;
  }
  const angle = (h / 997) * Math.PI * 2;
  const radius = 0.35 + (h % 7) * 0.06;
  return [Math.cos(angle) * radius, 0.35, Math.sin(angle) * radius];
}

export function countInstancesForElement(
  instances: SceneInstance[],
  elementId: string,
) {
  return instances.filter((i) => i.elementId === elementId).length;
}

function countEvaluatedElectrons(lesson: Lesson, instances: SceneInstance[]) {
  const ids = lesson.evaluation.electronElementIds;
  return instances.filter((i) => ids.includes(i.elementId)).length;
}

function targetElectronTotal(lesson: Lesson) {
  return lesson.evaluation.correctAnswer.reduce((a, b) => a + b, 0);
}

export type SidebarHitBox = {
  elementId: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type InteractionPhase =
  | "idle"
  | "hoverObject"
  | "hoverSidebarItem"
  | "pinchStart"
  | "draggingObject"
  | "pinchEnd";

export type HandCursorClient = {
  x: number;
  y: number;
  visible: boolean;
};

export type WorkspaceState = {
  lesson: Lesson | null;
  instances: SceneInstance[];
  selectedInstanceId: string | null;
  gestureMode: GestureMode;
  lastGestureLabel: string;
  cameraError: string | null;
  orbitSuspended: boolean;
  /** Client-space cursor for mirrored webcam overlay (px). */
  handCursor: HandCursorClient;
  interactionPhase: InteractionPhase;
  hoveredInstanceId: string | null;
  hoveredSidebarElementId: string | null;
  handDragInstanceId: string | null;
  sidebarHitBoxes: SidebarHitBox[];
  /** Floating name tags on 3D objects (drei Html), not TextMesh. */
  sceneLabelsVisible: boolean;
  setLesson: (lesson: Lesson | null) => void;
  resetSceneFromLesson: (lesson: Lesson) => void;
  spawnElement: (elementId: string) => string | null;
  selectInstance: (instanceId: string | null) => void;
  removeSelected: () => void;
  removeInstance: (instanceId: string) => void;
  moveInstance: (instanceId: string, position: [number, number, number]) => void;
  setGestureMode: (mode: WorkspaceState["gestureMode"]) => void;
  setLastGestureLabel: (label: string) => void;
  setCameraError: (msg: string | null) => void;
  setOrbitSuspended: (v: boolean) => void;
  useMouseOnly: () => void;
  setHandCursor: (c: HandCursorClient) => void;
  setInteractionPhase: (p: InteractionPhase) => void;
  setHoveredInstanceId: (id: string | null) => void;
  setHoveredSidebarElementId: (id: string | null) => void;
  setHandDragInstanceId: (id: string | null) => void;
  setSidebarHitBoxes: (boxes: SidebarHitBox[]) => void;
  /** Re-mount hand pipeline (camera + MediaPipe). Call from mouse-only mode. */
  requestHandMode: () => void;
  /** Snap electron to nearest vacant slot after drag (slot_shells lessons only). */
  snapElectronAfterDrag: (instanceId: string) => void;
  setSceneLabelsVisible: (visible: boolean) => void;
  toggleSceneLabels: () => void;
};

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  lesson: null,
  instances: [],
  selectedInstanceId: null,
  gestureMode: "idle",
  lastGestureLabel: "—",
  cameraError: null,
  orbitSuspended: false,
  handCursor: { x: 0, y: 0, visible: false },
  interactionPhase: "idle",
  hoveredInstanceId: null,
  hoveredSidebarElementId: null,
  handDragInstanceId: null,
  sidebarHitBoxes: [],
  sceneLabelsVisible: true,

  setLesson: (lesson) => set({ lesson }),

  resetSceneFromLesson: (lesson) =>
    set({
      lesson,
      instances: buildInitialInstances(lesson),
      selectedInstanceId: null,
      orbitSuspended: false,
      handCursor: { x: 0, y: 0, visible: false },
      interactionPhase: "idle",
      hoveredInstanceId: null,
      hoveredSidebarElementId: null,
      handDragInstanceId: null,
    }),

  spawnElement: (elementId) => {
    const lesson = get().lesson;
    if (!lesson) return null;
    const def = lesson.elements.find((e) => e.id === elementId);
    if (!def) return null;
    if (lesson.evaluation.electronElementIds.includes(elementId)) {
      const cap = targetElectronTotal(lesson);
      if (countEvaluatedElectrons(lesson, get().instances) >= cap) {
        return null;
      }
    }
    const n = countInstancesForElement(get().instances, elementId);
    const pos = spawnOffsetFor(elementId, n);
    const instanceId = newId();
    set((s) => ({
      instances: [
        ...s.instances,
        {
          instanceId,
          elementId,
          position: pos,
          rotation: def.primitive === "torus" ? [Math.PI / 2, 0, 0] : [0, 0, 0],
          scale: def.defaultScale,
          source: "spawned",
        },
      ],
      selectedInstanceId: instanceId,
    }));
    return instanceId;
  },

  selectInstance: (instanceId) => set({ selectedInstanceId: instanceId }),

  removeSelected: () => {
    const id = get().selectedInstanceId;
    if (!id) return;
    set((s) => ({
      instances: s.instances.filter((i) => i.instanceId !== id),
      selectedInstanceId: null,
      handDragInstanceId:
        s.handDragInstanceId === id ? null : s.handDragInstanceId,
    }));
  },

  removeInstance: (instanceId) =>
    set((s) => ({
      instances: s.instances.filter((i) => i.instanceId !== instanceId),
      selectedInstanceId:
        s.selectedInstanceId === instanceId ? null : s.selectedInstanceId,
      handDragInstanceId:
        s.handDragInstanceId === instanceId ? null : s.handDragInstanceId,
    })),

  moveInstance: (instanceId, position) =>
    set((s) => ({
      instances: s.instances.map((i) =>
        i.instanceId === instanceId ? { ...i, position: [...position] } : i,
      ),
    })),

  setGestureMode: (gestureMode) => set({ gestureMode }),
  setLastGestureLabel: (lastGestureLabel) => set({ lastGestureLabel }),
  setCameraError: (cameraError) => set({ cameraError }),
  setOrbitSuspended: (orbitSuspended) => set({ orbitSuspended }),

  useMouseOnly: () =>
    set({
      gestureMode: "fallback",
      cameraError: null,
      orbitSuspended: false,
      handDragInstanceId: null,
      interactionPhase: "idle",
    }),

  requestHandMode: () =>
    set({
      gestureMode: "idle",
      cameraError: null,
      orbitSuspended: false,
      handCursor: { x: 0, y: 0, visible: false },
    }),

  snapElectronAfterDrag: (instanceId) => {
    const lesson = get().lesson;
    const insts = get().instances;
    if (!lesson || lesson.evaluation.assignment !== "slot_shells") return;
    const inst = insts.find((i) => i.instanceId === instanceId);
    if (!inst) return;
    const pos = computeSnapPositionForElectron(lesson, insts, instanceId, {
      x: inst.position[0],
      z: inst.position[2],
    });
    if (pos) {
      get().moveInstance(instanceId, pos);
    }
  },

  setHandCursor: (handCursor) => set({ handCursor }),
  setInteractionPhase: (interactionPhase) => set({ interactionPhase }),
  setHoveredInstanceId: (hoveredInstanceId) => set({ hoveredInstanceId }),
  setHoveredSidebarElementId: (hoveredSidebarElementId) =>
    set({ hoveredSidebarElementId }),
  setHandDragInstanceId: (handDragInstanceId) => set({ handDragInstanceId }),
  setSidebarHitBoxes: (sidebarHitBoxes) => set({ sidebarHitBoxes }),

  setSceneLabelsVisible: (visible) => set({ sceneLabelsVisible: visible }),

  toggleSceneLabels: () =>
    set((s) => ({ sceneLabelsVisible: !s.sceneLabelsVisible })),
}));

export function getElementDef(
  lesson: Lesson,
  elementId: string,
): LessonElement | undefined {
  return lesson.elements.find((e) => e.id === elementId);
}
