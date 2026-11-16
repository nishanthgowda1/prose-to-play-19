/** Browser-safe lossless MP4 assembly; no inference or credit mutations. */
export async function stitchVideos(
  blobs: Blob[],
  onProgress: (value: number) => void,
): Promise<Blob> {
  if (blobs.length < 2) throw new Error("Select at least two clips.");
  const {
    Input,
    BlobSource,
    ALL_FORMATS,
    Output,
    Mp4OutputFormat,
    BufferTarget,
    EncodedPacketSink,
    EncodedVideoPacketSource,
    EncodedAudioPacketSource,
  } = await import("mediabunny");
  const inputs = blobs.map(
    (blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS }),
  );
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  try {
    const tracks = await Promise.all(
      inputs.map(async (input) => {
        const video = await input.getPrimaryVideoTrack();
        const audio = await input.getPrimaryAudioTrack();
        if (!video) throw new Error("One of the clips has no video track.");
        const config = await video.getDecoderConfig();
        if (!config || !video.codec) throw new Error("This video format cannot be stitched.");
        return { video, audio, config, audioConfig: await audio?.getDecoderConfig() };
      }),
    );
    const first = tracks[0];
    if (!first || !first.video.codec) throw new Error("No video to stitch.");
    const signature = (config: VideoDecoderConfig | AudioDecoderConfig) => {
      const { description, ...fields } = config;
      const bytes = description
        ? Array.from(
            ArrayBuffer.isView(description)
              ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
              : new Uint8Array(description),
          )
        : [];
      return JSON.stringify({ ...fields, description: bytes });
    };
    if (tracks.some((track) => signature(track.config) !== signature(first.config))) {
      throw new Error(
        "These clips have different video settings. Choose clips with the same resolution and framing.",
      );
    }
    const withAudio = tracks.find((track) => track.audio && track.audioConfig);
    if (
      withAudio?.audioConfig &&
      tracks.some(
        (track) =>
          track.audioConfig &&
          signature(track.audioConfig) !== signature(withAudio.audioConfig as AudioDecoderConfig),
      )
    ) {
      throw new Error(
        "These clips have incompatible sound formats. Choose clips generated with the same settings.",
      );
    }
    const videoSource = new EncodedVideoPacketSource(first.video.codec);
    output.addVideoTrack(videoSource, { rotation: first.video.rotation });
    const audioSource = withAudio?.audio?.codec
      ? new EncodedAudioPacketSource(withAudio.audio.codec)
      : null;
    if (audioSource) output.addAudioTrack(audioSource);
    await output.start();
    let offset = 0;
    for (const [index, track] of tracks.entries()) {
      const start = await inputs[index]?.getFirstTimestamp();
      const end = await inputs[index]?.computeDuration();
      if (start === undefined || end === undefined || end <= start) {
        throw new Error("One of the clips is empty.");
      }
      const videoSink = new EncodedPacketSink(track.video);
      const firstPacket = await videoSink.getFirstPacket();
      if (!firstPacket || firstPacket.type !== "key")
        throw new Error("A clip is missing its starting frame.");
      await Promise.all([
        (async () => {
          for await (const packet of videoSink.packets()) {
            await videoSource.add(packet.clone({ timestamp: packet.timestamp - start + offset }), {
              decoderConfig: track.config,
            });
          }
        })(),
        (async () => {
          if (!audioSource || !track.audio || !track.audioConfig) return;
          for await (const packet of new EncodedPacketSink(track.audio).packets()) {
            await audioSource.add(packet.clone({ timestamp: packet.timestamp - start + offset }), {
              decoderConfig: track.audioConfig,
            });
          }
        })(),
      ]);
      offset += end - start;
      onProgress(Math.round(((index + 1) / tracks.length) * 100));
    }
    await output.finalize();
    if (!target.buffer) throw new Error("The combined video could not be created.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  } finally {
    inputs.forEach((input) => input.dispose());
  }
}

export async function deliverVideo(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "video/mp4" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
