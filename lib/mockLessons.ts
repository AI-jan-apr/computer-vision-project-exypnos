import type { Lesson } from "./lessonSchema";

/** Mock lessons: interaction-first loop (concept → task → live evaluation). */

export const MOCK_LESSON_ATOMIC: Lesson = {
  title: "البنية الذرية",
  topic: "نموذج بسيط",
  concept: {
    text:
      "النواة في الوسط، والإلكترونات تدور حولها في مسارات نسميها أغلفة. هنا يمثّل المدار غلافًا واحدًا.",
  },
  task: {
    instruction: "أضف ثلاثة إلكترونات ووزّعها على المدار حول النواة.",
    targetConfiguration: [3],
  },
  hint: "اسحب الإلكترونات من الأسفل وضعها على المدار حتى يكتمل العدد المطلوب.",
  elements: [
    {
      id: "nucleus",
      name: "نواة",
      kind: "core_object",
      primitive: "sphere",
      label: "نواة",
      colorHint: "#dc2626",
      interactions: ["select", "move"],
      defaultScale: [0.55, 0.55, 0.55],
    },
    {
      id: "electron",
      name: "إلكترون",
      kind: "particle",
      primitive: "sphere",
      label: "إلكترون",
      colorHint: "#2563eb",
      interactions: ["select", "move"],
      defaultScale: [0.14, 0.14, 0.14],
    },
    {
      id: "orbit_ring",
      name: "مدار",
      kind: "shell_visual",
      primitive: "torus",
      label: "غلاف",
      colorHint: "#94a3b8",
      interactions: ["select", "move"],
      defaultScale: [1.1, 1.1, 0.08],
    },
  ],
  sceneSetup: {
    environment: "lab",
    cameraMode: "orbit",
    startingObjects: ["nucleus", "orbit_ring"],
  },
  evaluation: {
    correctAnswer: [3],
    shellElementIds: ["orbit_ring"],
    electronElementIds: ["electron"],
    assignment: "torus_ring",
  },
};

export const MOCK_LESSON_ELECTRON_CONFIG: Lesson = {
  title: "ترتيب الإلكترونات",
  topic: "أغلفة الطاقة",
  concept: {
    text:
      "في نموذج بور المبسّط: الغلاف الأول يتسع لإلكترونين، والغلاف الثاني لثمانية. املأ المواضع الظاهرة حول كل غلاف.",
  },
  task: {
    instruction:
      "أضيفي ستة إلكترونات وضعي اثنين في الغلاف الأول وأربعة في الثاني (في المواضع المرسومة).",
    targetConfiguration: [2, 4],
  },
  hint:
    "قرّبي الإصبع والإبهام فوق «إلكترون» في الشريط السفلي لإضافة جسيم، ثم حرّكيه فوق الدائرة المناسبة حتى يلتصق في أحد المواضع الفارغة.",
  elements: [
    {
      id: "nucleus_dot",
      name: "نواة",
      kind: "core_object",
      primitive: "sphere",
      label: "نواة",
      colorHint: "#dc2626",
      interactions: ["select", "move"],
      defaultScale: [0.32, 0.32, 0.32],
    },
    {
      id: "shell_inner",
      name: "الغلاف الأول",
      kind: "shell_ring",
      primitive: "torus",
      label: "الغلاف الأول",
      colorHint: "#16a34a",
      interactions: ["select", "move"],
      defaultScale: [0.52, 0.52, 0.05],
    },
    {
      id: "shell_outer",
      name: "الغلاف الثاني",
      kind: "shell_ring",
      primitive: "torus",
      label: "الغلاف الثاني",
      colorHint: "#0284c7",
      interactions: ["select", "move"],
      defaultScale: [0.9, 0.9, 0.045],
    },
    {
      id: "electron_free",
      name: "إلكترون",
      kind: "particle",
      primitive: "sphere",
      label: "إلكترون",
      colorHint: "#6366f1",
      interactions: ["select", "move"],
      defaultScale: [0.12, 0.12, 0.12],
    },
  ],
  sceneSetup: {
    environment: "abstract",
    cameraMode: "orbit",
    startingObjects: ["nucleus_dot", "shell_inner", "shell_outer"],
  },
  evaluation: {
    correctAnswer: [2, 4],
    shellElementIds: ["shell_inner", "shell_outer"],
    electronElementIds: ["electron_free"],
    assignment: "slot_shells",
    shellSlotCapacities: [2, 8],
  },
};

export const MOCK_LESSON_BONDING: Lesson = {
  title: "الألفة والروابط",
  topic: "نقل الإلكترون",
  concept: {
    text:
      "في التفاعل الأيوني ينتقل إلكترون من ذرة الفلز (مثل الصوديوم) إلى ذرة اللافلز (مثل الكلور).",
  },
  task: {
    instruction:
      "ضع إلكترونًا واحدًا قرب ذرة الصوديوم وإلكترونًا آخر قرب ذرة الكلور.",
    targetConfiguration: [1, 1],
  },
  hint: "اقترب بالإلكترون من المركز الأزرق لكل ذرة حتى يُحسب ضمن منطقتها.",
  elements: [
    {
      id: "sodium_atom",
      name: "صوديوم",
      kind: "atom_model",
      primitive: "sphere",
      label: "Na",
      colorHint: "#eab308",
      interactions: ["select", "move"],
      defaultScale: [0.38, 0.38, 0.38],
    },
    {
      id: "chlorine_atom",
      name: "كلور",
      kind: "atom_model",
      primitive: "sphere",
      label: "Cl",
      colorHint: "#22c55e",
      interactions: ["select", "move"],
      defaultScale: [0.38, 0.38, 0.38],
    },
    {
      id: "electron_transfer",
      name: "إلكترون",
      kind: "particle",
      primitive: "sphere",
      label: "إلكترون",
      colorHint: "#3b82f6",
      interactions: ["select", "move"],
      defaultScale: [0.12, 0.12, 0.12],
    },
    {
      id: "bond_connector",
      name: "رابطة",
      kind: "bond_visual",
      primitive: "cylinder",
      label: "رابطة",
      colorHint: "#a78bfa",
      interactions: ["select", "move"],
      defaultScale: [0.08, 0.6, 0.08],
    },
  ],
  sceneSetup: {
    environment: "lab",
    cameraMode: "orbit",
    startingObjects: ["sodium_atom", "chlorine_atom"],
  },
  evaluation: {
    correctAnswer: [1, 1],
    shellElementIds: ["sodium_atom", "chlorine_atom"],
    electronElementIds: ["electron_transfer"],
    assignment: "sphere_zone",
    sphereCaptureFactor: 1.28,
  },
};

export const MOCK_LESSON_ACIDS_BASES: Lesson = {
  title: "الأحماض والقواعد",
  topic: "مؤشر ومزج",
  concept: {
    text:
      "تتغيّر ألوان مؤشر الحموضة بحسب الوسط؛ نمثّل ذلك بقطرتين بجانب الحمض والقاعدة.",
  },
  task: {
    instruction:
      "أضف قطرة مؤشر بجانب قارورة الحمض وأخرى بجانب قارورة القاعدة.",
    targetConfiguration: [1, 1],
  },
  hint: "قرّب القطرة من مركز قارورة الحمض أو القاعدة حتى تُحسب في مكانها.",
  elements: [
    {
      id: "beaker",
      name: "دورق",
      kind: "glassware",
      primitive: "cylinder",
      label: "دورق",
      colorHint: "#e0f2fe",
      interactions: ["select", "move"],
      defaultScale: [0.35, 0.55, 0.35],
    },
    {
      id: "acid_flask",
      name: "حمض",
      kind: "reagent",
      primitive: "sphere",
      label: "حمض",
      colorHint: "#f87171",
      interactions: ["select", "move"],
      defaultScale: [0.28, 0.28, 0.28],
    },
    {
      id: "base_flask",
      name: "قاعدة",
      kind: "reagent",
      primitive: "sphere",
      label: "قاعدة",
      colorHint: "#60a5fa",
      interactions: ["select", "move"],
      defaultScale: [0.28, 0.28, 0.28],
    },
    {
      id: "indicator_drop",
      name: "قطرة مؤشر",
      kind: "indicator",
      primitive: "sphere",
      label: "مؤشر",
      colorHint: "#c084fc",
      interactions: ["select", "move"],
      defaultScale: [0.1, 0.1, 0.1],
    },
    {
      id: "ph_strip",
      name: "شريط pH",
      kind: "indicator_tool",
      primitive: "plane",
      label: "pH",
      colorHint: "#fde68a",
      interactions: ["select", "move"],
      defaultScale: [0.45, 0.12, 0.02],
    },
  ],
  sceneSetup: {
    environment: "classroom",
    cameraMode: "orbit",
    startingObjects: ["beaker", "acid_flask", "base_flask", "ph_strip"],
  },
  evaluation: {
    correctAnswer: [1, 1],
    shellElementIds: ["acid_flask", "base_flask"],
    electronElementIds: ["indicator_drop"],
    assignment: "sphere_zone",
    sphereCaptureFactor: 1.85,
  },
};

export const ALL_MOCK_LESSONS: Lesson[] = [
  MOCK_LESSON_ATOMIC,
  MOCK_LESSON_ELECTRON_CONFIG,
  MOCK_LESSON_BONDING,
  MOCK_LESSON_ACIDS_BASES,
];
