import { createServerFn } from "@tanstack/react-start";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

function requireKey() {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI is not configured for this project yet.");
  return key;
}

async function gatewayError(res: Response) {
  const text = await res.text();
  let message = text;
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: { message?: string } };
    message = parsed.message ?? parsed.error?.message ?? text;
  } catch {
    /* keep raw text */
  }
  if (res.status === 429) {
    return new Error(message || "Too many requests right now. Please wait a moment and try again.");
  }
  if (res.status === 402) {
    return new Error(
      message || "You are out of AI credits. Add credits in Settings to keep generating.",
    );
  }
  return new Error(message || `Request failed (${res.status}).`);
}

/** Turn a short idea into a rich, cinematic video prompt. */
export const expandPrompt = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      idea: string;
      style?: string;
      camera?: string;
      effect?: string;
      mood?: string;
      aspect?: string;
    }) => {
      const idea = input?.idea?.trim();
      if (!idea) throw new Error("Please describe a scene first.");
      return {
        idea: idea.slice(0, 500),
        style: (input.style ?? "").slice(0, 40),
        camera: (input.camera ?? "").slice(0, 60),
        effect: (input.effect ?? "").slice(0, 40),
        mood: (input.mood ?? "").slice(0, 40),
        aspect: (input.aspect ?? "16:9").slice(0, 10),
      };
    },
  )
  .handler(async ({ data }) => {
    const key = requireKey();
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const { streamText } = await import("ai");
    const { styleLook } = await import("./studio-constants");

    const direction = [
      `Art direction: ${styleLook(data.style || "anime")}.`,
      data.camera ? `Camera: ${data.camera}.` : "",
      data.effect && data.effect !== "none" ? `Atmosphere: ${data.effect}.` : "",
      data.mood && data.mood !== "none" ? `Mood: ${data.mood}.` : "",
      `Framing: ${data.aspect}.`,
    ]
      .filter(Boolean)
      .join(" ");

    const gateway = createLovableAiGatewayProvider(key);
    const result = streamText({
      model: gateway("google/gemini-3.6-flash"),
      system:
        "You write prompts for an AI video model. Turn the user's idea into ONE vivid English paragraph (max 90 words) describing: the scene and subjects, the visual/animation style, camera movement, action beats, lighting and mood. Honour the supplied art direction exactly. Be concrete and cinematic. Output only the prompt text, no preamble, no quotes, no lists.",
      prompt: `${data.idea}\n\n${direction}`,
    });

    const text = await result.text;
    return { prompt: text.trim() };
  });

/** Start a short, cheap video generation job. */
export const startVideo = createServerFn({ method: "POST" })
  .inputValidator((input: { prompt: string; seconds?: string; size?: string }) => {
    const prompt = input?.prompt?.trim();
    if (!prompt) throw new Error("Prompt is empty.");
    const sizes = ["1280x720", "720x1280", "1920x1080", "1080x1920"];
    const size = sizes.includes(input.size ?? "") ? input.size! : "1280x720";
    const hd = size === "1920x1080" || size === "1080x1920";
    const seconds = hd
      ? "8"
      : ["4", "6", "8"].includes(input.seconds ?? "")
        ? input.seconds!
        : "4";
    return { prompt: prompt.slice(0, 2000), seconds, size };
  })
  .handler(async ({ data }) => {
    const key = requireKey();
    const res = await fetch(`${GATEWAY}/videos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/veo-3.1-lite",
        prompt: data.prompt,
        seconds: data.seconds,
        size: data.size,
      }),
    });
    if (!res.ok) throw await gatewayError(res);
    const job = (await res.json()) as { id: string; status: string };
    return { id: job.id, status: job.status };
  });


export type VideoPoll =
  | { status: "in_progress"; progress: number }
  | { status: "completed"; dataUrl: string }
  | { status: "failed"; message: string };

/** Poll a job; when it is done, hand the clip back to the browser. */
export const pollVideo = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => {
    const id = input?.id?.trim();
    if (!id) throw new Error("Missing job id.");
    return { id };
  })
  .handler(async ({ data }): Promise<VideoPoll> => {
    const key = requireKey();
    const res = await fetch(`${GATEWAY}/videos/${data.id}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw await gatewayError(res);
    const job = (await res.json()) as {
      status: string;
      progress?: number;
      error?: { code?: string; message?: string };
    };

    if (job.status === "failed") {
      return {
        status: "failed",
        message:
          job.error?.message ??
          "The clip could not be generated. Try describing the scene differently.",
      };
    }
    if (job.status !== "completed") {
      return { status: "in_progress", progress: job.progress ?? 0 };
    }

    const contentRes = await fetch(`${GATEWAY}/videos/${data.id}/content`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!contentRes.ok) throw await gatewayError(contentRes);
    const bytes = new Uint8Array(await contentRes.arrayBuffer());
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return { status: "completed", dataUrl: `data:video/mp4;base64,${btoa(binary)}` };
  });
