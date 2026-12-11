/* ==========================================================================
   SCORING
   --------------------------------------------------------------------------
   Perhitungan akurasi dan grade.
   ========================================================================== */

function calcAccuracy() {
  if (judgedCount <= 0) return 0;
  let sum = 0;
  for (const k in ACC_WEIGHTS) sum += stats[k] * ACC_WEIGHTS[k];
  return Math.max(0, Math.min(1, sum / judgedCount));
}

function gradeFor(acc, sc) {
  for (const r of GRADE_RULES) if (acc >= r.acc && sc >= r.score && !(r.noMiss && stats.MISS > 0)) return r.g;
  return 'C';
}
