"use client";

import {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { Canvas, ThreeEvent, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
  Environment,
  Html,
  Edges,
} from "@react-three/drei";
import * as THREE from "three";
import { Camera as MPCamera } from "@mediapipe/camera_utils";
import {
  HandLatchTracker,
  loadHands,
  smooth2D,
} from "@/lib/gestureDetector";
import type { MediaPipeLandmark } from "@/lib/gestureDetector";
import {
  getElementDef,
  resolveElementColor,
  useWorkspaceStore,
} from "@/lib/sceneBuilder";
import type { SceneInstance } from "@/lib/types";
import type { PrimitiveKind } from "@/lib/lessonSchema";
import {
  ELECTRON_SLOT_Y,
  enumerateSlots,
  orderedShellInstances,
} from "@/lib/shellSlots";
import { AlertCircle, Camera as CameraIcon, Plus } from "lucide-react";

const GROUND_Y = ELECTRON_SLOT_Y;

type CameraPermissionBannerProps = {
  visible: boolean;
  message: string | null;
  onUseMouse: () => void;
};

function CameraPermissionBanner({
  visible,
  message,
  onUseMouse,
}: CameraPermissionBannerProps) {
  if (!visible) return null;
  return (
    <div
      role="alert"
      className="absolute inset-x-4 top-4 z-10 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-md backdrop-blur"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">لم تُفعّل الكاميرا</p>
        <p className="mt-1 text-amber-900/90">
          {message ??
            "يمكنكِ المتابعة بالماوس، أو الضغط أدناه ثم السماح بالكاميرا من شريط العنوان لاحقًا."}
        </p>
        <button
          type="button"
          onClick={onUseMouse}
          className="mt-3 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          التبديل إلى الماوس
        </button>
      </div>
    </div>
  );
}

function SelectionEdges({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <Edges
      color="#0d9488"
      threshold={20}
      lineWidth={2}
      renderOrder={1000}
    />
  );
}

function PrimitiveBody({
  kind,
  color,
  selected,
  hovered,
}: {
  kind: PrimitiveKind;
  color: string;
  selected: boolean;
  hovered: boolean;
}) {
  const emissive =
    selected ? "#115e59" : hovered ? "#0d9488" : "#000000";
  const emissiveIntensity = selected ? 0.24 : hovered ? 0.14 : 0;
  const mat = (
    <meshStandardMaterial
      color={color}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
      metalness={0.12}
      roughness={0.42}
    />
  );

  switch (kind) {
    case "sphere":
      return (
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[1, 40, 40]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
    case "cube":
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
    case "torus":
      return (
        <mesh castShadow receiveShadow>
          <torusGeometry args={[1, 0.12, 16, 64]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
    case "cylinder":
      return (
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1, 1, 1, 32]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
    case "plane":
      return (
        <mesh castShadow receiveShadow>
          <planeGeometry args={[1, 1]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
    default:
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          {mat}
          <SelectionEdges visible={selected || hovered} />
        </mesh>
      );
  }
}

type LessonMeshProps = {
  instance: SceneInstance;
  primitive: PrimitiveKind;
  color: string;
  selected: boolean;
  hovered: boolean;
  draggingByHand: boolean;
  onSelect: (id: string) => void;
  dragPlane: THREE.Plane;
  label: string;
  labelsVisible: boolean;
};

function meshesEqual(a: SceneInstance, b: SceneInstance) {
  if (a.instanceId !== b.instanceId || a.elementId !== b.elementId) return false;
  if (
    a.position[0] !== b.position[0] ||
    a.position[1] !== b.position[1] ||
    a.position[2] !== b.position[2]
  )
    return false;
  const ar = a.rotation ?? [0, 0, 0];
  const br = b.rotation ?? [0, 0, 0];
  if (ar[0] !== br[0] || ar[1] !== br[1] || ar[2] !== br[2]) return false;
  const as = a.scale ?? [1, 1, 1];
  const bs = b.scale ?? [1, 1, 1];
  return as[0] === bs[0] && as[1] === bs[1] && as[2] === bs[2];
}

const LessonInstanceMesh = memo(function LessonInstanceMesh({
  instance,
  primitive,
  color,
  selected,
  hovered,
  draggingByHand,
  onSelect,
  dragPlane,
  label,
  labelsVisible,
}: LessonMeshProps) {
  const group = useRef<THREE.Group>(null);
  const dragging = useRef(false);

  const scale = instance.scale ?? [1, 1, 1];

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    dragging.current = true;
    onSelect(instance.instanceId);
    useWorkspaceStore.getState().setLastGestureLabel("سحب بالماوس في المشهد");
    useWorkspaceStore.getState().setOrbitSuspended(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    e.stopPropagation();
    const p = new THREE.Vector3();
    if (e.ray.intersectPlane(dragPlane, p)) {
      useWorkspaceStore
        .getState()
        .moveInstance(instance.instanceId, [p.x, GROUND_Y, p.z]);
    }
  };

  const endDrag = (e: ThreeEvent<PointerEvent>) => {
    dragging.current = false;
    useWorkspaceStore.getState().snapElectronAfterDrag(instance.instanceId);
    useWorkspaceStore.getState().setOrbitSuspended(false);
    try {
      (e.target as Element).releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.userData.instanceId = instance.instanceId;
    g.userData.pickable = true;
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.userData.instanceId = instance.instanceId;
        o.userData.pickable = true;
      }
    });
  }, [instance.instanceId]);

  const labelTone =
    selected
      ? "bg-teal-800 text-white ring-teal-600"
      : draggingByHand
        ? "bg-amber-600 text-white ring-amber-500"
        : hovered
          ? "bg-teal-100 text-teal-900 ring-teal-300"
          : "bg-white/95 text-lab-800 ring-lab-200";

  return (
    <group
      ref={group}
      position={instance.position}
      rotation={instance.rotation ?? [0, 0, 0]}
      scale={scale}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerOut={(e) => {
        if (dragging.current) return;
        endDrag(e);
      }}
    >
      <PrimitiveBody
        kind={primitive}
        color={color}
        selected={selected}
        hovered={hovered}
      />
      {labelsVisible && (
        <Html
          position={[0, 1.12, 0]}
          center
          distanceFactor={9}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold shadow-md ring-1 ${labelTone}`}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}, areLessonMeshPropsEqual);

function areLessonMeshPropsEqual(a: LessonMeshProps, b: LessonMeshProps) {
  return (
    a.selected === b.selected &&
    a.hovered === b.hovered &&
    a.draggingByHand === b.draggingByHand &&
    a.primitive === b.primitive &&
    a.color === b.color &&
    a.label === b.label &&
    a.labelsVisible === b.labelsVisible &&
    meshesEqual(a.instance, b.instance)
  );
}

function ShellSlotDecorations() {
  const lesson = useWorkspaceStore((s) => s.lesson);
  const instances = useWorkspaceStore((s) => s.instances);
  const labelsVisible = useWorkspaceStore((s) => s.sceneLabelsVisible);

  const slotData = useMemo(() => {
    if (!lesson || lesson.evaluation.assignment !== "slot_shells") {
      return { slots: [] as ReturnType<typeof enumerateSlots>, overlays: [] as {
        instanceId: string;
        position: [number, number, number];
        label: string;
        capacity: number;
      }[] };
    }
    const caps = lesson.evaluation.shellSlotCapacities!;
    const shells = orderedShellInstances(lesson, instances);
    const overlays = shells.map((inst, si) => ({
      instanceId: inst.instanceId,
      position: inst.position as [number, number, number],
      label: getElementDef(lesson, inst.elementId)?.label ?? "",
      capacity: caps[si] ?? 0,
    }));
    return { slots: enumerateSlots(lesson, instances), overlays };
  }, [lesson, instances]);

  if (!lesson || lesson.evaluation.assignment !== "slot_shells") {
    return null;
  }

  return (
    <>
      {slotData.slots.map((s, i) => (
        <group
          key={`slot-${s.shellIndex}-${s.slotIndex}-${i}`}
          position={[s.x, GROUND_Y, s.z]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.062, 0.016, 12, 28]} />
            <meshStandardMaterial
              color="#64748b"
              transparent
              opacity={0.38}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      {labelsVisible &&
        slotData.overlays.map((row) => (
          <Html
            key={row.instanceId}
            position={[
              row.position[0],
              row.position[1] + 0.52,
              row.position[2],
            ]}
            center
            distanceFactor={7.5}
            style={{ pointerEvents: "none" }}
          >
            <div className="min-w-[104px] rounded-lg border border-lab-200 bg-white/95 px-2 py-1.5 text-center shadow-sm">
              <div className="text-[10px] font-bold text-lab-900">{row.label}</div>
              <div className="text-[9px] font-semibold text-teal-800">
                السعة: {row.capacity}
              </div>
            </div>
          </Html>
        ))}
    </>
  );
}

function OrbitWithStore() {
  const suspended = useWorkspaceStore((s) => s.orbitSuspended);
  return (
    <OrbitControls
      makeDefault
      enableDamping
      enabled={!suspended}
      dampingFactor={0.08}
      minDistance={2.5}
      maxDistance={14}
      maxPolarAngle={Math.PI / 2 - 0.05}
    />
  );
}

function SceneObjects() {
  const lesson = useWorkspaceStore((s) => s.lesson);
  const instances = useWorkspaceStore((s) => s.instances);
  const selectedId = useWorkspaceStore((s) => s.selectedInstanceId);
  const hoveredId = useWorkspaceStore((s) => s.hoveredInstanceId);
  const handDragId = useWorkspaceStore((s) => s.handDragInstanceId);
  const labelsVisible = useWorkspaceStore((s) => s.sceneLabelsVisible);
  const selectInstance = useWorkspaceStore((s) => s.selectInstance);

  const dragPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y),
    [],
  );

  const onSelect = useCallback(
    (id: string) => {
      selectInstance(id);
    },
    [selectInstance],
  );

  if (!lesson) return null;

  return (
    <>
      {instances.map((inst) => {
        const def = getElementDef(lesson, inst.elementId);
        if (!def) return null;
        return (
          <LessonInstanceMesh
            key={inst.instanceId}
            instance={inst}
            primitive={def.primitive}
            color={resolveElementColor(def)}
            selected={selectedId === inst.instanceId}
            hovered={hoveredId === inst.instanceId}
            draggingByHand={handDragId === inst.instanceId}
            onSelect={onSelect}
            dragPlane={dragPlane}
            label={def.label}
            labelsVisible={labelsVisible}
          />
        );
      })}
    </>
  );
}

function pickSceneInstanceId(
  raycaster: THREE.Raycaster,
  scene: THREE.Scene,
): string | null {
  const objs: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.userData?.pickable && o.userData?.instanceId) objs.push(o);
  });
  const hits = raycaster.intersectObjects(objs, true);
  for (const h of hits) {
    let o: THREE.Object3D | null = h.object;
    while (o) {
      if (o.userData?.instanceId) {
        return o.userData.instanceId as string;
      }
      o = o.parent;
    }
  }
  return null;
}

function HandInteractionBridge({
  videoRef,
}: {
  videoRef: React.RefObject<HTMLVideoElement>;
}) {
  const { camera, gl, scene } = useThree();
  const tracker = useRef(new HandLatchTracker());
  const smoothClient = useRef({ x: 0, y: 0 });
  const smoothReady = useRef(false);
  const prevIndexPinch = useRef(false);
  const prevMiddlePinch = useRef(false);
  const lastDeleteAt = useRef(0);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    let camUtils: MPCamera | null = null;
    type HandsApiInstance = {
      setOptions: (opts: Record<string, unknown>) => void;
      onResults: (cb: (results: { multiHandLandmarks?: unknown }) => void) => void;
      send: (inputs: { image: HTMLVideoElement }) => Promise<void>;
      close: () => void;
    };
    let handsApi: HandsApiInstance | null = null;

    const video = videoRef.current;
    if (!video) return;
    const tr = tracker.current;

    const onResults = (results: { multiHandLandmarks?: unknown }) => {
      if (cancelled) return;
      const store = useWorkspaceStore.getState();
      const frame = tr.process(
        results.multiHandLandmarks as MediaPipeLandmark[][],
      );
      const rect = gl.domElement.getBoundingClientRect();

      if (!frame.present) {
        smoothReady.current = false;
        store.setHandCursor({ x: 0, y: 0, visible: false });
        store.setHoveredInstanceId(null);
        store.setHoveredSidebarElementId(null);
        if (prevIndexPinch.current && store.handDragInstanceId) {
          store.setHandDragInstanceId(null);
          store.setInteractionPhase("pinchEnd");
          store.setOrbitSuspended(false);
        }
        prevIndexPinch.current = false;
        prevMiddlePinch.current = false;
        return;
      }

      const mirrorX = 1 - frame.indexTipNorm.x;
      const ny = frame.indexTipNorm.y;
      let px = rect.left + mirrorX * rect.width;
      let py = rect.top + ny * rect.height;

      if (!smoothReady.current) {
        smoothClient.current = { x: px, y: py };
        smoothReady.current = true;
      } else {
        smoothClient.current = smooth2D(smoothClient.current, { x: px, y: py }, 0.3);
      }
      px = smoothClient.current.x;
      py = smoothClient.current.y;

      store.setHandCursor({ x: px, y: py, visible: true });

      let sidebarHit: string | null = null;
      for (const b of store.sidebarHitBoxes) {
        if (
          px >= b.left &&
          px <= b.right &&
          py >= b.top &&
          py <= b.bottom
        ) {
          sidebarHit = b.elementId;
          break;
        }
      }

      const ndcX = ((px - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((py - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

      const sceneHit = sidebarHit
        ? null
        : pickSceneInstanceId(raycaster, scene);

      store.setHoveredSidebarElementId(sidebarHit);
      store.setHoveredInstanceId(sidebarHit ? null : sceneHit);

      const dragId = store.handDragInstanceId;
      if (frame.indexPinched && dragId) {
        store.setInteractionPhase("draggingObject");
      } else if (sidebarHit) {
        store.setInteractionPhase("hoverSidebarItem");
      } else if (sceneHit) {
        store.setInteractionPhase("hoverObject");
      } else {
        store.setInteractionPhase("idle");
      }

      if (frame.middlePinched && !prevMiddlePinch.current) {
        const sel = store.selectedInstanceId;
        if (sel) {
          const now = performance.now();
          if (now - lastDeleteAt.current > 600) {
            lastDeleteAt.current = now;
            store.removeSelected();
            store.setLastGestureLabel("حذف بالإيماءة");
          }
        }
      }
      prevMiddlePinch.current = frame.middlePinched;

      const idx = frame.indexPinched;
      if (idx && !prevIndexPinch.current) {
        store.setInteractionPhase("pinchStart");
        store.setOrbitSuspended(true);
        if (sidebarHit) {
          const newId = store.spawnElement(sidebarHit);
          if (newId) {
            store.setHandDragInstanceId(newId);
            store.setLastGestureLabel("إضافة من الشريط");
          } else if (
            store.lesson?.evaluation.electronElementIds.includes(sidebarHit)
          ) {
            store.setLastGestureLabel("وصلت للحد الأقصى من الإلكترونات لهذا الدرس");
          }
        } else if (sceneHit) {
          store.selectInstance(sceneHit);
          store.setHandDragInstanceId(sceneHit);
          store.setLastGestureLabel("سحب في المشهد");
        } else {
          store.selectInstance(null);
          store.setHandDragInstanceId(null);
          store.setOrbitSuspended(false);
          store.setLastGestureLabel("قبضة فوق فراغ");
        }
      }

      if (idx && prevIndexPinch.current) {
        const sid = store.handDragInstanceId;
        if (sid) {
          const target = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(plane, target)) {
            store.moveInstance(sid, [target.x, GROUND_Y, target.z]);
          }
        }
      }

      if (!idx && prevIndexPinch.current) {
        const releasedId = store.handDragInstanceId;
        if (releasedId) {
          store.snapElectronAfterDrag(releasedId);
        }
        store.setHandDragInstanceId(null);
        store.setInteractionPhase("pinchEnd");
        store.setOrbitSuspended(false);
        store.setLastGestureLabel("إفلات العنصر");
      }

      prevIndexPinch.current = idx;
    };

    (async () => {
      const { Hands } = await loadHands();
      if (cancelled) return;
      handsApi = new Hands({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      }) as HandsApiInstance;
      handsApi.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.72,
        minTrackingConfidence: 0.58,
      });
      handsApi.onResults(onResults);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        useWorkspaceStore.getState().setGestureMode("tracking");
        useWorkspaceStore.getState().setCameraError(null);

        camUtils = new MPCamera(video, {
          onFrame: async () => {
            if (!cancelled && handsApi) await handsApi.send({ image: video });
          },
          width: 640,
          height: 480,
        });
        camUtils.start();
      } catch {
        useWorkspaceStore.getState().setGestureMode("camera_denied");
        useWorkspaceStore
          .getState()
          .setCameraError("رفض المتصفح الإذن بالكاميرا");
      }
    })();

    return () => {
      cancelled = true;
      try {
        camUtils?.stop?.();
      } catch {
        /* ignore */
      }
      try {
        handsApi?.close?.();
      } catch {
        /* ignore */
      }
      tr.reset();
      if (video.srcObject) {
        const tracks = (video.srcObject as MediaStream).getTracks();
        tracks.forEach((t) => t.stop());
        video.srcObject = null;
      }
      prevIndexPinch.current = false;
      prevMiddlePinch.current = false;
      smoothReady.current = false;
    };
  }, [camera, gl, plane, raycaster, scene, videoRef]);

  return null;
}

function SceneRig({ videoRef }: { videoRef: React.RefObject<HTMLVideoElement> }) {
  const mode = useWorkspaceStore((s) => s.gestureMode);

  return (
    <>
      <color attach="background" args={["#e4eef5"]} />
      <ambientLight intensity={0.5} />
      <hemisphereLight
        color="#f0f9ff"
        groundColor="#94a3b8"
        intensity={0.45}
      />
      <directionalLight
        position={[6, 10, 4]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#d2e4f0" roughness={0.92} metalness={0.02} />
      </mesh>
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.32}
        scale={14}
        blur={2.2}
        far={5}
      />
      <Suspense fallback={null}>
        <Environment preset="city" />
      </Suspense>
      <SceneObjects />
      <ShellSlotDecorations />
      <OrbitWithStore />
      {mode !== "fallback" && mode !== "camera_denied" && (
        <HandInteractionBridge videoRef={videoRef} />
      )}
    </>
  );
}

function ElementsSidebar() {
  const lesson = useWorkspaceStore((s) => s.lesson);
  const instances = useWorkspaceStore((s) => s.instances);
  const gestureMode = useWorkspaceStore((s) => s.gestureMode);
  const spawnElement = useWorkspaceStore((s) => s.spawnElement);
  const hoveredSidebarId = useWorkspaceStore((s) => s.hoveredSidebarElementId);
  const setSidebarHitBoxes = useWorkspaceStore((s) => s.setSidebarHitBoxes);
  const containerRef = useRef<HTMLDivElement>(null);

  const measure = useCallback(() => {
    if (!lesson) {
      setSidebarHitBoxes([]);
      return;
    }
    const root = containerRef.current;
    if (!root) return;
    const boxes = lesson.elements
      .map((el) => {
        const btn = root.querySelector<HTMLButtonElement>(
          `[data-spawn-id="${el.id}"]`,
        );
        if (!btn) return null;
        const r = btn.getBoundingClientRect();
        return {
          elementId: el.id,
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
        };
      })
      .filter((b): b is NonNullable<typeof b> => b !== null);
    setSidebarHitBoxes(boxes);
  }, [lesson, setSidebarHitBoxes]);

  useLayoutEffect(() => {
    measure();
  }, [measure, instances, gestureMode]);

  useEffect(() => {
    const ro = new ResizeObserver(() => measure());
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [measure]);

  if (!lesson) return null;

  return (
    <div
      ref={containerRef}
      className="relative z-[70] border-t border-lab-200 bg-white/95 px-3 py-3"
      aria-label="العناصر المتاحة"
    >
      <p className="mb-2 text-xs font-bold text-lab-800">العناصر المتاحة</p>
      <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto scroll-thin">
        {lesson.elements.map((el) => (
          <button
            key={el.id}
            type="button"
            data-spawn-id={el.id}
            onClick={() => {
              const newId = spawnElement(el.id);
              useWorkspaceStore.getState().setLastGestureLabel(
                newId
                  ? "إضافة من الشريط بالماوس"
                  : lesson.evaluation.electronElementIds.includes(el.id)
                    ? "وصلت للحد الأقصى من الإلكترونات لهذا الدرس"
                    : "إضافة من الشريط بالماوس",
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-chem-accent ${
              hoveredSidebarId === el.id
                ? "border-chem-accent bg-teal-50 text-teal-900 ring-2 ring-chem-accent/40"
                : "border-lab-200 bg-lab-50 text-lab-800 hover:border-chem-accent hover:bg-white"
            }`}
          >
            <Plus className="h-3.5 w-3.5 shrink-0 text-chem-accent" aria-hidden />
            {el.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function HandCursorOverlay() {
  const cursor = useWorkspaceStore((s) => s.handCursor);
  const mode = useWorkspaceStore((s) => s.gestureMode);
  if (mode === "fallback" || mode === "camera_denied" || !cursor.visible) {
    return null;
  }
  return (
    <div
      className="pointer-events-none fixed z-[80] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-chem-accent/90 shadow-lg ring-2 ring-chem-accent/50"
      style={{ left: cursor.x, top: cursor.y }}
      aria-hidden
    />
  );
}

export function ScenePanel() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const gestureMode = useWorkspaceStore((s) => s.gestureMode);
  const cameraError = useWorkspaceStore((s) => s.cameraError);
  const useMouseOnly = useWorkspaceStore((s) => s.useMouseOnly);

  useEffect(() => {
    const releaseOrbit = () =>
      useWorkspaceStore.getState().setOrbitSuspended(false);
    window.addEventListener("pointerup", releaseOrbit);
    window.addEventListener("pointercancel", releaseOrbit);
    return () => {
      window.removeEventListener("pointerup", releaseOrbit);
      window.removeEventListener("pointercancel", releaseOrbit);
    };
  }, []);

  return (
    <div className="relative flex h-full min-h-[440px] flex-col overflow-hidden rounded-2xl border border-lab-200 bg-gradient-to-b from-white via-lab-50 to-lab-100 shadow-panel">
      <HandCursorOverlay />
      <div className="flex flex-wrap items-center gap-2 border-b border-lab-100 bg-white/80 px-4 py-2.5 text-xs text-lab-700">
        <CameraIcon className="h-3.5 w-3.5 shrink-0 text-chem-accent" aria-hidden />
        <span className="leading-relaxed">
          أضيفي عنصرًا جديدًا بإشارة السبابة إلى أحد أزرار العناصر في الأسفل ثم
          قرّبي السبابة والإبهام؛ اسحبي العنصر إلى موضعه ثم اتركيه. لحذف العنصر
          المحدد، قرّبي الإصبع الوسطى والإبهام. المؤشر الدائري يتبع طرف السبابة.
        </span>
      </div>
      <CameraPermissionBanner
        visible={gestureMode === "camera_denied"}
        message={cameraError}
        onUseMouse={useMouseOnly}
      />
      <video
        ref={videoRef}
        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
        playsInline
        muted
        autoPlay
        aria-hidden
      />
      <div className="relative min-h-[400px] flex-1 outline-none">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [4.2, 3.2, 5.2], fov: 45, near: 0.1, far: 80 }}
          onPointerMissed={() => {
            useWorkspaceStore.getState().selectInstance(null);
          }}
        >
          <SceneRig videoRef={videoRef} />
        </Canvas>
      </div>
      <ElementsSidebar />
    </div>
  );
}
