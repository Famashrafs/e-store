/**
 * Pictures we store come in three sizes, made at upload: the full picture
 * (up to 1600px), a medium copy (800px) and a small one (320px). A grid
 * thumbnail asks for the small copy so it never downloads the full file.
 * Any other address (a link, a file in /img) is returned unchanged.
 */
export type PictureSize = "full" | "medium" | "small";

export function imageUrl(url: string, size: PictureSize = "full"): string {
  if (!/^\/api\/images\/[a-f0-9]{24}$/i.test(url.trim())) {
    return url;
  }

  return size === "full" ? url : `${url}?v=${size}`;
}
