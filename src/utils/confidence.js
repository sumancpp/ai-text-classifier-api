function defaultConfidence() {
  return 0.6;
}

function clampConfidence(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) {
    return defaultConfidence();
  }
  const clamped = Math.min(1, Math.max(0, num));
  return Number(clamped.toFixed(2));
}

module.exports = { defaultConfidence, clampConfidence };
