# Chemistry interactive learning (MVP)

Arabic-first (RTL) lesson workspace: **3D scene** (React Three Fiber), **hand gestures** (MediaPipe Hands), **mouse fallback**, and **live evaluation** of student arrangements (e.g. electron shells via slot model).

---

## Prerequisites

- **Node.js** 20.x LTS or newer  
- **npm** 10+ (or compatible package manager)  
- A **browser** with WebGL and (for hand mode) **camera** access (`getUserMedia`)

See `requirements.txt` for a short environment checklist.

---

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home flow stores generated/selected lessons in `sessionStorage` before navigating to `/lesson`.

```bash
npm run build    # production build
npm run start    # run production server
npm run lint     # ESLint (Next.js config)
```

---

## Tech stack

| Layer | Choice |
|--------|--------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| 3D | Three.js + `@react-three/fiber` + `@react-three/drei` |
| State | Zustand (`lib/sceneBuilder.ts`) |
| Validation | Zod (`lib/lessonSchema.ts`) |
| Hand tracking | `@mediapipe/hands` + `@mediapipe/camera_utils` |

---

## Repository layout

```
chem-learning-mvp/
├── app/
│   ├── api/lesson/route.ts   # POST: returns lesson JSON (mock / generator)
│   ├── lesson/page.tsx       # Main workspace: header, content panel, ScenePanel
│   ├── page.tsx              # Landing + prompt / lesson selection
│   ├── layout.tsx            # Root layout, RTL (`dir="rtl"`), fonts
│   └── globals.css           # Design tokens / base styles
├── components/
│   ├── ScenePanel.tsx        # Canvas, orbit controls, hand bridge, sidebar spawn, slot visuals
│   ├── LessonContentPanel.tsx   # Concept, task, hint, live status
│   ├── GestureStatusBadge.tsx   # Hand/mouse mode + last action (Arabic)
│   ├── PromptInput.tsx
│   └── LoadingOverlay.tsx
├── lib/
│   ├── lessonSchema.ts       # Zod schema + `parseLesson` / `safeParseLesson`
│   ├── mockLessons.ts        # Built-in lessons (atomic, shells, bonding, acids/bases)
│   ├── mockLessonGenerator.ts # Keyword routing + `TEACHER_SYSTEM_PROMPT` for LLM JSON
│   ├── sceneBuilder.ts       # Zustand store: instances, gestures, spawn, snap, modes
│   ├── evaluateLesson.ts     # Distribution + `evaluateLessonState` (torus / zones / slots)
│   ├── shellSlots.ts         # Slot positions, snapping, slot-based evaluation
│   ├── gestureDetector.ts    # MediaPipe → pinch latches + smoothed cursor
│   └── types.ts              # `SceneInstance`, `GestureMode`, etc.
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.*             # (if present) Next.js options
```

Path alias: `@/*` → project root (see `tsconfig.json`).

---

## Data model: lessons

Lessons are **JSON** validated by `lessonSchema`:

- **`concept`** — short text  
- **`task`** — `instruction` + `targetConfiguration` (per-shell or per-zone counts)  
- **`elements`** — spawnable 3D definitions (`id`, `primitive`, `label`, `defaultScale`, …)  
- **`sceneSetup`** — `startingObjects`, `environment`, `cameraMode`  
- **`evaluation`** — `correctAnswer`, `shellElementIds`, `electronElementIds`, `assignment`  
  - `torus_ring` | `sphere_zone` | **`slot_shells`** (+ `shellSlotCapacities` when using slots)  
- **`hint`** (optional)

Runtime flow: `resetSceneFromLesson` builds `instances[]`; user spawns/moves objects; **`evaluateLessonState`** runs on each change for the status panel.

---

## Runtime architecture (mental model)

1. **`useWorkspaceStore`** (`sceneBuilder.ts`) is the single source of truth for the active lesson, scene instances, selection, hand cursor, sidebar hit boxes, and gesture/orbit flags.  
2. **`ScenePanel`** hosts the R3F `<Canvas>`: meshes per instance, **hand interaction** (`HandInteractionBridge`) mapping the fingertip to screen → raycast / sidebar rects, pinch drag, middle-finger delete.  
3. **`LessonContentPanel`** reads the same store (instances) and calls **`evaluateLesson`** for Arabic status strings.  
4. **Hand vs mouse**: `gestureMode` drives whether MediaPipe runs; `requestHandMode` / `useMouseOnly` toggle without a full page reload.

---

## Extending the project

| Goal | Where to look |
|------|----------------|
| New lesson type / evaluation rule | `lessonSchema.ts`, `evaluateLesson.ts`, `shellSlots.ts` |
| New mock lesson | `mockLessons.ts`, optional keyword in `mockLessonGenerator.ts` |
| Gesture tuning | `gestureDetector.ts`, pinch thresholds / disambiguation |
| 3D appearance / interaction | `ScenePanel.tsx` (`LessonInstanceMesh`, `ShellSlotDecorations`, …) |
| API / LLM output shape | `app/api/lesson/route.ts`, `TEACHER_SYSTEM_PROMPT` |

---

## Notes for Windows / CI

- `npm run build` may occasionally hit file-lock issues on `.next` (e.g. trace files). Retry or exclude antivirus scanning on the project folder if needed.  
- Typecheck without a full Next build: `npx tsc --noEmit`.

---

## License

Private / as specified by the project owner.
