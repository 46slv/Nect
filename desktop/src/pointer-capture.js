// Pointer capture is best-effort: a pointer may already have ended before capture is
// delivered, and non-browser DOM hosts may not implement the method. Callers decide
// whether a failed capture cancels the interaction or falls back to document events.
export function capturePointer(element, pointerId) {
  const setPointerCapture = element?.setPointerCapture;
  if (typeof setPointerCapture !== 'function') return true;
  try {
    setPointerCapture.call(element, pointerId);
    return true;
  } catch {
    return false;
  }
}
