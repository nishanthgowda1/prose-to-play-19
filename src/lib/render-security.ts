/** Price comes from the validated model configuration, never from the caller. */
export function renderCreditCost(seconds: string, resolution: string): number {
  const duration = Number(seconds);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Invalid duration.");
  return Math.round((duration / 4) * 10 * (resolution === "1080p" ? 2 : 1));
}

export function requireOwnedJob(
  job: { id: string; user_id: string } | null,
  userId: string,
): { id: string; user_id: string } {
  if (!job || job.user_id !== userId) throw new Error("Video job not found.");
  return job;
}
