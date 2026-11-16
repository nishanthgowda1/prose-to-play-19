import { creditCost } from "./profile";

export const MIN_SCENES = 2;
export const MAX_SCENES = 5;

/** Total credits for a storyboard: the sum of each scene at 720p. */
export function storyboardCost(scenes: { seconds: string }[]): number {
  return scenes.reduce((sum, s) => sum + creditCost(s.seconds, "720p"), 0);
}
