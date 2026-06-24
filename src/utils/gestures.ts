export type GestureType =
  | 'UNKNOWN'
  | 'DRAW'        // 1 finger (index only)
  | 'ERASE'       // 2 fingers (index + middle)
  | 'MOVE'        // Pinch (thumb + index close)
  | 'IDLE'        // Open palm (all fingers)
  | 'CLEAR'       // Fist (all fingers closed)
  | 'SAVE'        // Thumbs up
  | 'CYCLE_COLOR'; // 3 fingers (index + middle + ring)

export interface Point {
  x: number;
  y: number;
  z: number;
}

// Euclidean distance helper
export function getDistance(p1: Point, p2: Point): number {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    Math.pow(p1.z - p2.z, 2)
  );
}

// Helper to determine if a finger is extended
function isExtended(tip: Point, pip: Point, mcp: Point): boolean {
  return tip.y < pip.y && pip.y < mcp.y;
}

export function detectGesture(landmarks: Point[], handedness: 'Left' | 'Right'): GestureType {
  if (!landmarks || landmarks.length < 21) return 'UNKNOWN';

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const thumbIP = landmarks[3];
  const thumbMCP = landmarks[2];

  const indexTip = landmarks[8];
  const indexPIP = landmarks[6];
  const indexMCP = landmarks[5];

  const middleTip = landmarks[12];
  const middlePIP = landmarks[10];
  const middleMCP = landmarks[9];

  const ringTip = landmarks[16];
  const ringPIP = landmarks[14];
  const ringMCP = landmarks[13];

  const pinkyTip = landmarks[20];
  const pinkyPIP = landmarks[18];
  const pinkyMCP = landmarks[17];

  // Calculate extended states
  const isIndexExtended = isExtended(indexTip, indexPIP, indexMCP);
  const isMiddleExtended = isExtended(middleTip, middlePIP, middleMCP);
  const isRingExtended = isExtended(ringTip, ringPIP, ringMCP);
  const isPinkyExtended = isExtended(pinkyTip, pinkyPIP, pinkyMCP);

  // Thumb extended check based on handedness
  let isThumbExtended = false;
  if (handedness === 'Right') {
    isThumbExtended = thumbTip.x < thumbIP.x && thumbIP.x < thumbMCP.x;
  } else {
    isThumbExtended = thumbTip.x > thumbIP.x && thumbIP.x > thumbMCP.x;
  }
  const isThumbPointingUp = thumbTip.y < thumbIP.y && thumbIP.y < thumbMCP.y && Math.abs(thumbTip.x - wrist.x) < 0.15;

  // Pinch distance
  const thumbIndexDist = getDistance(thumbTip, indexTip);

  // --- PINCH / MOVE --- thumb + index tips close together
  if (thumbIndexDist < 0.045 && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return 'MOVE';
  }

  // --- THUMBS UP / SAVE --- thumb points up, all others folded
  if (isThumbPointingUp && !isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    if (thumbTip.y < indexMCP.y - 0.05) {
      return 'SAVE';
    }
  }

  // --- FIST / CLEAR --- all fingers folded
  if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended && thumbTip.y > indexMCP.y) {
    return 'CLEAR';
  }

  // --- OPEN PALM / IDLE --- all fingers extended
  if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended) {
    return 'IDLE';
  }

  // --- THREE FINGERS / CYCLE COLOR --- index + middle + ring extended
  if (isIndexExtended && isMiddleExtended && isRingExtended && !isPinkyExtended) {
    return 'CYCLE_COLOR';
  }

  // --- TWO FINGERS / ERASE --- index + middle extended
  if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return 'ERASE';
  }

  // --- ONE FINGER / DRAW --- only index extended
  if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return 'DRAW';
  }

  return 'UNKNOWN';
}

// Gesture smoother using sliding window majority vote
export class GestureSmoother {
  private history: GestureType[] = [];
  private windowSize: number;

  constructor(windowSize: number = 7) {
    this.windowSize = windowSize;
  }

  add(gesture: GestureType): GestureType {
    this.history.push(gesture);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const counts: { [key in GestureType]?: number } = {};
    let maxCount = 0;
    let majorityGesture: GestureType = 'UNKNOWN';

    for (const g of this.history) {
      counts[g] = (counts[g] || 0) + 1;
      if (counts[g]! > maxCount) {
        maxCount = counts[g]!;
        majorityGesture = g;
      }
    }

    return majorityGesture;
  }

  clear() {
    this.history = [];
  }
}
