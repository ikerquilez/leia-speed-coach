// Small JPEG previews made on the phone before upload, so lists of clips are
// recognisable without downloading the videos. Best effort: null when the
// browser can't decode the file (the list then shows an icon).

const MAX_EDGE = 480;
const TIMEOUT_MS = 8000;

function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob | null> {
  if (!width || !height) return Promise.resolve(null);
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", 0.72));
}

function photoThumb(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (b: Blob | null) => {
      URL.revokeObjectURL(url);
      resolve(b);
    };
    img.onload = () => toJpeg(img, img.naturalWidth, img.naturalHeight).then(done, () => done(null));
    img.onerror = () => done(null);
    img.src = url;
  });
}

function videoThumb(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const done = (b: Blob | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(b);
    };
    const timer = setTimeout(() => done(null), TIMEOUT_MS);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => {
      // A little way in, so the preview isn't a black first frame.
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    };
    video.onseeked = () => toJpeg(video, video.videoWidth, video.videoHeight).then(done, () => done(null));
    video.onerror = () => done(null);
    video.src = url;
    video.load();
  });
}

export async function makeThumb(file: File, kind: "video" | "photo"): Promise<Blob | null> {
  try {
    return await (kind === "photo" ? photoThumb(file) : videoThumb(file));
  } catch {
    return null;
  }
}
