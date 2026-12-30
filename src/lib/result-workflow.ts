// Mirrors _WORKFLOW_ORDER in Django's result_service: a score moves one step
// at a time, and only published scores count on report cards.
export const RESULT_STEPS: Record<string, { action: string; label: string }> = {
  entered: { action: "submit", label: "Submit" },
  submitted: { action: "review", label: "Review" },
  reviewed: { action: "verify", label: "Verify" },
  verified: { action: "publish", label: "Publish" },
};
