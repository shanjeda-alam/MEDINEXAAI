import { supabase } from "@/integrations/supabase/client";

export const PHOTO_BUCKET = "injury-photos";
const MAX_SIDE = 1280;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export type PreparedImage = { blob: Blob; dataUrl: string };

/**
 * Resizes a photo in the browser and re-encodes it as JPEG.
 * Re-encoding drops embedded metadata such as GPS location.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Use a JPG, PNG or WebP photo.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That photo is too large. Choose one under 15 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That photo could not be opened.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("That photo could not be processed.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("That photo could not be processed."))), "image/jpeg", 0.82),
  );
  return { blob, dataUrl };
}

/** Saves a prepared photo to the signed-in person's private folder and returns its path. */
export async function uploadInjuryPhoto(userId: string, blob: Blob): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw new Error("The photo could not be uploaded. Please try again.");
  return path;
}

export async function signedPhotoUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
