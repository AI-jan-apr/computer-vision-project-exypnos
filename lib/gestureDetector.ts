/**
 * MediaPipe → stable pinch latches + raw index tip (normalized image space).
 * Mirror X in the consumer for front-facing webcam so screen ray matches what the user sees.
 *
 * Pinch "active" states follow the hysteresis latch, not raw distance < PINCH_ON, so a held
 * pinch stays active while the finger drifts slightly (fixes broken drag/delete mid-gesture).
 */

const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_TIP = 12;

const PINCH_ON = 0.052;
const PINCH_OFF = 0.09;
const MIDDLE_NOT_PINCHING = 0.07;
/** Middle–thumb must be clearly closer than index–thumb to count as delete (disambiguation). */
const MIDDLE_CLOSER_EPS = 0.006;

export type MediaPipeLandmark = { x: number; y: number; z?: number };

export type HandFrameResult = {
  present: boolean;
  /** Normalized [0,1] in MediaPipe image space (before mirror). */
  indexTipNorm: { x: number; y: number };
  indexPinched: boolean;
  middlePinched: boolean;
};

function distance2D(a: MediaPipeLandmark, b: MediaPipeLandmark) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function updateLatch(latched: boolean, dist: number, on: number, off: number) {
  if (latched) return dist <= off;
  return dist < on;
}

/**
 * Stateful latch; call once per vision frame.
 */
export class HandLatchTracker {
  private indexLatched = false;
  private middleLatched = false;

  reset() {
    this.indexLatched = false;
    this.middleLatched = false;
  }

  process(
    multiLandmarks: MediaPipeLandmark[][] | null | undefined,
  ): HandFrameResult {
    const hand = multiLandmarks?.[0];
    if (!hand) {
      this.indexLatched = false;
      this.middleLatched = false;
      return {
        present: false,
        indexTipNorm: { x: 0.5, y: 0.5 },
        indexPinched: false,
        middlePinched: false,
      };
    }

    const thumb = hand[THUMB_TIP];
    const index = hand[INDEX_TIP];
    const middle = hand[MIDDLE_TIP];
    if (!thumb || !index || !middle) {
      return {
        present: false,
        indexTipNorm: { x: 0.5, y: 0.5 },
        indexPinched: false,
        middlePinched: false,
      };
    }

    const dTI = distance2D(thumb, index);
    const dTM = distance2D(thumb, middle);

    this.indexLatched = updateLatch(
      this.indexLatched,
      dTI,
      PINCH_ON,
      PINCH_OFF,
    );
    this.middleLatched = updateLatch(
      this.middleLatched,
      dTM,
      PINCH_ON,
      PINCH_OFF,
    );

    /**
     * Delete pose: middle–thumb pinch is the *closest* pinch (middle closer to thumb than index).
     * Do not require dTM < PINCH_ON while latched — that fails mid-hold when dTM drifts toward PINCH_OFF.
     */
    const middlePreferred =
      this.middleLatched && dTM < dTI - MIDDLE_CLOSER_EPS;

    const middlePinched = middlePreferred;
    const indexPinched =
      !middlePreferred &&
      this.indexLatched &&
      dTM > MIDDLE_NOT_PINCHING;

    return {
      present: true,
      indexTipNorm: { x: index.x, y: index.y },
      indexPinched,
      middlePinched,
    };
  }
}

export function smooth2D(
  prev: { x: number; y: number },
  next: { x: number; y: number },
  alpha: number,
) {
  return {
    x: prev.x + alpha * (next.x - prev.x),
    y: prev.y + alpha * (next.y - prev.y),
  };
}

export type HandsModule = typeof import("@mediapipe/hands");

export async function loadHands(): Promise<HandsModule> {
  return import("@mediapipe/hands");
}
