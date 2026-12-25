import type { PointerEvent } from "react";

/**
 * A mouse that is really pointing at something. A finger is not, and neither is
 * the move of zero that Safari reports when the page scrolls under a mouse that
 * stands still.
 */
export function isPointing({ pointerType, movementX, movementY }: PointerEvent): boolean {
  return pointerType !== "touch" && (movementX !== 0 || movementY !== 0);
}
