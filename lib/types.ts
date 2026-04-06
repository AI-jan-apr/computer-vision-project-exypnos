import type { PrimitiveKind } from "./lessonSchema";

export type { PrimitiveKind };

export type SceneInstance = {
  instanceId: string;
  elementId: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  source: "preset" | "spawned";
};

export type GestureMode = "idle" | "camera_denied" | "tracking" | "fallback";
