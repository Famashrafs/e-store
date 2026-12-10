/**
 * Turns a file the admin picked into a data URL small enough to upload.
 * Phone photos are several megabytes; the browser shrinks them to 1600px on
 * the long edge first, which keeps the request far under the server's limit
 * and still looks sharp on a product page.
 */
export const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

/** What we accept from disk before shrinking. */
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

const MAX_EDGE = 1600;
const MEDIUM_EDGE = 800;
const SMALL_EDGE = 320;
const JPEG_QUALITY = 0.82;
/** Below this a picture is sent as it is, so a small PNG keeps transparency. */
const PASS_THROUGH_BYTES = 400 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read"));
    reader.readAsDataURL(file);
  });
}

async function loadPicture(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Falls through to the <img> path below.
    }
  }

  const url = URL.createObjectURL(file);

  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("That file is not a picture"));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface PreparedPicture {
  /** Up to 1600px on the long edge. */
  full: string;
  /** 800px, for the product page's main picture. */
  medium: string;
  /** 320px, for grids, thumbnails and cart lines. */
  small: string;
}

function render(
  picture: ImageBitmap | HTMLImageElement,
  width: number,
  height: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("This browser cannot prepare the picture");
  }

  // A white base keeps transparent areas from turning black in the JPEG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

function scaled(
  picture: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
  maxEdge: number
): string {
  const scale = Math.min(1, maxEdge / Math.max(width, height));

  return render(picture, width * scale, height * scale);
}

/**
 * Makes the three sizes once, in the browser, so the server never has to
 * resize anything and the page can ask for the size it actually shows.
 */
export async function prepareImage(file: File): Promise<PreparedPicture> {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Only JPEG, PNG, WebP or GIF pictures");
  }

  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("That picture is over 15 MB. Pick a smaller one.");
  }

  const picture = await loadPicture(file);
  const width = "width" in picture ? picture.width : 0;
  const height = "height" in picture ? picture.height : 0;

  if (width === 0 || height === 0) {
    throw new Error("That file is not a picture");
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));

  const full =
    scale === 1 && file.size <= PASS_THROUGH_BYTES
      ? await readAsDataUrl(file)
      : scaled(picture, width, height, MAX_EDGE);

  const medium = scaled(picture, width, height, MEDIUM_EDGE);
  const small = scaled(picture, width, height, SMALL_EDGE);

  if ("close" in picture && typeof picture.close === "function") {
    picture.close();
  }

  return { full, medium, small };
}
