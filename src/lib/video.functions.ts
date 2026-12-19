import { createServerFn } from "@tanstack/react-start";
import { generateVideo, getVideo, downloadVideo } from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateFramePath } from "./animation-input";
import { renderCreditCost, requireOwnedJob } from "./render-security";

function requireKey() {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI is not configured for this project yet.");
  return key;
}

/** Turn a short idea into a rich, cinematic video prompt. */
export const expandPrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
  .handler(async ({ data, context }) => {
    const { data: allowed, error } = await context.supabase.rpc("allow_prompt_expansion");
    if (error || !allowed) throw new Error("Too many prompt requests. Please wait a minute.");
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
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { prompt: string; seconds?: string; size?: string; framePath?: string }) => {
      const prompt = input?.prompt?.trim();
      if (!prompt) throw new Error("Prompt is empty.");
      const sizes = ["1280x720", "720x1280", "1920x1080", "1080x1920"];
      const size = sizes.includes(input.size ?? "") ? (input.size ?? "1280x720") : "1280x720";
      const hd = size === "1920x1080" || size === "1080x1920";
      const seconds = hd
        ? "8"
        : ["4", "6", "8"].includes(input.seconds ?? "")
          ? (input.seconds ?? "4")
          : "4";
      return { prompt: prompt.slice(0, 2000), seconds, size, framePath: input.framePath };
    },
  )
  .handler(async ({ data, context }) => {
    let image: { bytesBase64Encoded: string; mimeType: string } | undefined;
    if (data.framePath) {
      const path = validateFramePath(data.framePath, context.userId);
      const { data: blob, error } = await context.supabase.storage.from("clips").download(path);
      if (error || !blob) throw new Error("Starting image unavailable. Upload it again.");
      if (blob.size > 10 * 1024 * 1024) throw new Error("Starting image is too large.");
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      image = { bytesBase64Encoded: btoa(binary), mimeType: "image/jpeg" };
    }
    const portrait = data.size === "720x1280" || data.size === "1080x1920";
    const hd = data.size === "1920x1080" || data.size === "1080x1920";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: reservation, error: reserveError } = await supabaseAdmin.rpc(
      "claim_render_reservation",
      { _user_id: context.userId, _cost: renderCreditCost(data.seconds, hd ? "1080p" : "720p") },
    );
    if (reserveError || !reservation) throw new Error("Reserve credits before starting a render.");
    try {
      const job = await generateVideo({
        model: "google/veo-3.1-lite",
        instances: [{ prompt: data.prompt, ...(image ? { image } : {}) }],
        parameters: {
          ...(hd
            ? { resolution: "1080p" as const, durationSeconds: 8 as const }
            : { resolution: "720p" as const, durationSeconds: data.seconds === "8" ? 8 as const : data.seconds === "6" ? 6 as const : 4 as const }),
          sampleCount: 1,
          aspectRatio: portrait ? "9:16" : "16:9",
        },
      });
      const { error: recordError } = await supabaseAdmin
        .from("render_jobs")
        .update({ job_id: job.id })
        .eq("id", reservation)
        .eq("user_id", context.userId);
      if (recordError) throw new Error("Could not register this render.");
      return { id: job.id, status: job.status };
    } catch (error) {
      const { error: refundError } = await supabaseAdmin.rpc("settle_render_reservation", {
        _user_id: context.userId,
        _reservation: reservation,
        _state: "failed",
      });
      if (refundError) throw new Error("Render could not start. Credit recovery is pending.");
      throw error;
    }
  });

export type VideoPoll =
  | { status: "in_progress"; progress: number }
  | { status: "completed"; dataUrl: string }
  | { status: "failed"; message: string };

/** Poll a job; when it is done, hand the clip back to the browser. */
export const pollVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    const id = input?.id?.trim();
    if (!id) throw new Error("Missing job id.");
    return { id };
  })
  .handler(async ({ data, context }): Promise<VideoPoll> => {
    const { data: ownedJob, error: ownershipError } = await context.supabase
      .from("render_jobs")
      .select("id, user_id")
      .eq("job_id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (ownershipError) throw new Error("Video job not found.");
    const reservation = requireOwnedJob(ownedJob, context.userId);
    const job = (await getVideo(data.id)) as {
      status: string;
      progress?: number;
      error?: { code?: string; message?: string };
    };

    if (job.status === "failed") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.rpc("settle_render_reservation", {
        _user_id: context.userId,
        _reservation: reservation.id,
        _state: "failed",
      });
      if (error) throw new Error("Credit recovery is pending. Please check this render again.");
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

    const content = await downloadVideo(data.id);
    const bytes = new Uint8Array(await (await content.blob()).arrayBuffer());
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("settle_render_reservation", {
      _user_id: context.userId,
      _reservation: reservation.id,
      _state: "completed",
    });
    if (error) throw new Error("Could not finalize this render. Please check it again.");
    return { status: "completed", dataUrl: `data:video/mp4;base64,${btoa(binary)}` };
  });
