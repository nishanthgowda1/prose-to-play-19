// Client-safe vocabulary shared by the studio, gallery and marketing pages.

export type StyleId =
  "anime" | "ghibli" | "pixar" | "realistic" | "comic" | "cyberpunk" | "fantasy" | "noir";

export const STYLES: Array<{ id: StyleId; label: string; blurb: string; look: string }> = [
  {
    id: "anime",
    label: "Modern anime",
    blurb: "Crisp cel shading, dramatic key light",
    look: "modern japanese anime, cel shaded, crisp linework, dramatic rim lighting, vivid saturated palette, expressive motion smears",
  },
  {
    id: "ghibli",
    label: "Hand painted",
    blurb: "Painterly, warm, gouache textures",
    look: "hand painted animation, soft gouache textures, warm naturalistic palette, lush detailed backgrounds, gentle sunlight",
  },
  {
    id: "pixar",
    label: "Stylised 3D",
    blurb: "Soft global illumination, appealing shapes",
    look: "stylised 3d animated feature look, subsurface shading, soft global illumination, physically based rendering, appealing proportions",
  },
  {
    id: "realistic",
    label: "Cinematic real",
    blurb: "Photoreal film frame",
    look: "photorealistic cinematic footage, anamorphic lens, shallow depth of field, natural texture, filmic color grade",
  },
  {
    id: "comic",
    label: "Comic ink",
    blurb: "Bold ink, halftone, duotone",
    look: "graphic novel motion, bold ink outlines, halftone shading, limited duotone palette, dynamic perspective",
  },
  {
    id: "cyberpunk",
    label: "Cyberpunk neon",
    blurb: "Rain, neon, chrome",
    look: "cyberpunk look, neon signage reflections, wet asphalt, volumetric haze, magenta and cyan lighting, chrome details",
  },
  {
    id: "fantasy",
    label: "Epic fantasy",
    blurb: "Painterly high fantasy vistas",
    look: "epic fantasy cinematography, painterly light, god rays, sweeping vistas, ornate costume design, dramatic scale",
  },
  {
    id: "noir",
    label: "Monochrome noir",
    blurb: "High contrast black and white",
    look: "high contrast black and white noir cinematography, hard shadows, venetian blind light, heavy film grain, smoke in the air",
  },
];

export const CAMERA_MOVES = [
  "static lock-off",
  "slow push in",
  "pull out reveal",
  "handheld tracking",
  "orbit around subject",
  "crane up",
  "low angle dolly",
  "whip pan",
] as const;

export const EFFECTS = [
  "none",
  "rain",
  "snow",
  "embers",
  "petals",
  "dust motes",
  "fog",
  "sparks",
] as const;

export const MOODS = [
  "none",
  "hopeful",
  "ominous",
  "melancholic",
  "heroic",
  "serene",
  "chaotic",
] as const;

export const ASPECTS = [
  { id: "16:9", label: "16:9 wide", size: "1280x720" },
  { id: "9:16", label: "9:16 vertical", size: "720x1280" },
] as const;

export const DURATIONS = ["4", "6", "8"] as const;

/** Longer videos are rendered as chained 8 second segments and joined in the browser. */
export const LONG_DURATIONS = ["16", "24", "32"] as const;
export const SEGMENT_SECONDS = 8;

export type Aspect = (typeof ASPECTS)[number]["id"];
export type Duration = (typeof DURATIONS)[number] | (typeof LONG_DURATIONS)[number];

/** Number of engine renders needed for a length (1 for single clips). */
export function segmentCount(seconds: string): number {
  const n = Number(seconds);
  return n > SEGMENT_SECONDS ? Math.ceil(n / SEGMENT_SECONDS) : 1;
}

export const PROMPT_IDEAS = [
  "Two warriors sparring in a misty bamboo forest at dawn",
  "A paper boat racing down a rain-flooded street",
  "A neon street food stall in Tokyo during heavy rain",
  "A lion made of sand walking across a desert dune",
  "A cathedral of ice collapsing in slow motion",
  "A lone astronaut planting a flag on a black beach",
];

export const PIPELINE = [
  {
    id: "read",
    label: "Read the sentence",
    body: "Your line is parsed for subject, setting, action and tone.",
  },
  {
    id: "direct",
    label: "Art direction",
    body: "Style, camera move, weather and mood are folded into the brief.",
  },
  {
    id: "prompt",
    label: "Prompt engineering",
    body: "A language model expands everything into one dense cinematic paragraph you can edit.",
  },
  {
    id: "frames",
    label: "Frame synthesis",
    body: "A diffusion video model renders every frame from noise at 24fps.",
  },
  {
    id: "deliver",
    label: "Delivery",
    body: "The MP4 streams back to your browser, plays instantly and downloads on demand.",
  },
  {
    id: "vault",
    label: "Local vault",
    body: "The clip is written to your device's own storage. Nothing is uploaded or kept by us.",
  },
] as const;

export function styleLook(id: string): string {
  return (STYLES.find((s) => s.id === id) ?? STYLES[0]!).look;
}

export function styleLabel(id: string): string {
  return (STYLES.find((s) => s.id === id) ?? STYLES[0]!).label;
}

export function aspectSize(id: string): string {
  return (ASPECTS.find((a) => a.id === id) ?? ASPECTS[0]!).size;
}

export const MOTION_LEVELS = [
  { id: "low", label: "Low", hint: "subtle, restrained movement" },
  { id: "medium", label: "Medium", hint: "natural, steady movement" },
  { id: "high", label: "High", hint: "fast, kinetic, high-energy movement" },
] as const;

export type MotionLevel = (typeof MOTION_LEVELS)[number]["id"];

export const RESOLUTIONS = [
  { id: "720p", label: "720p", wide: "1280x720", tall: "720x1280" },
  { id: "1080p", label: "1080p", wide: "1920x1080", tall: "1080x1920" },
] as const;

export type Resolution = (typeof RESOLUTIONS)[number]["id"];

/** Veo only renders 1080p at 8 seconds. */
export const RESOLUTION_1080_SECONDS = "8";

export function renderSize(aspect: string, resolution: string): string {
  const res = RESOLUTIONS.find((r) => r.id === resolution) ?? RESOLUTIONS[0]!;
  return aspect === "9:16" ? res.tall : res.wide;
}

export function motionHint(id: string): string {
  return (MOTION_LEVELS.find((m) => m.id === id) ?? MOTION_LEVELS[1]!).hint;
}
