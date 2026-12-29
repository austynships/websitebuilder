// Resizes an image in the browser before upload (PRD 8.8): max 1600px wide,
// converted to WebP (JPEG on browsers that can't encode WebP).

export const MAX_WIDTH = 1600;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INPUT_BYTES = 30 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export class ImageError extends Error {}

const isHeic = (file: File) => /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);

export async function prepareImage(file: File): Promise<{ blob: Blob; format: "webp" | "jpg" }> {
  if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    throw new ImageError("SVG files aren't supported. Please use a JPG, PNG or WebP image.");
  }
  if (!ACCEPTED.includes(file.type) && !isHeic(file)) {
    throw new ImageError("Please choose a JPG, PNG or WebP image.");
  }
  if (file.size > MAX_INPUT_BYTES) throw new ImageError("That image is too large. Please choose one under 30 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError(
      isHeic(file)
        ? "This is an iPhone HEIC photo, which your browser can't open. Export it as a JPG first (in Photos, use Share → Save as JPEG), or on your iPhone set Settings → Camera → Formats → Most Compatible."
        : "We couldn't read that image. It may be damaged; try another file.",
    );
  }

  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageError("Your browser couldn't process that image.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob("image/webp", 0.82);
  let format: "webp" | "jpg" = "webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await toBlob("image/jpeg", 0.85);
    format = "jpg";
  }
  if (!blob) throw new ImageError("Your browser couldn't process that image.");
  if (blob.size > MAX_UPLOAD_BYTES) throw new ImageError("That image is still over 5 MB after resizing. Please choose a smaller one.");
  return { blob, format };
}
