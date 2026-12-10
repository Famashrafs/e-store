/** The square size the header and the account page draw a picture at. */
export const AVATAR_SIZE = 320;
/** Keeps the data URL well under the API's 1 MB body limit. */
const MAX_DATA_URL_LENGTH = 620_000;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export class AvatarFileError extends Error {}

/**
 * Turns a picture the customer picked into a square JPEG data URL. It is
 * cropped from the centre and scaled down here so a 6 MB phone photo still
 * fits in the profile field, and the upload needs no file storage server.
 */
export function readAvatarFile(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return Promise.reject(
      new AvatarFileError("Choose a PNG, JPEG or WebP picture.")
    );
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new AvatarFileError("That file could not be read."));
    reader.onload = () => {
      const image = new Image();

      image.onerror = () => reject(new AvatarFileError("That file is not a picture."));
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new AvatarFileError("This browser cannot prepare the picture."));
          return;
        }

        const side = Math.min(image.width, image.height);
        const left = (image.width - side) / 2;
        const top = (image.height - side) / 2;

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        context.drawImage(
          image,
          left,
          top,
          side,
          side,
          0,
          0,
          AVATAR_SIZE,
          AVATAR_SIZE
        );

        let dataUrl = canvas.toDataURL("image/jpeg", 0.85);

        if (dataUrl.length > MAX_DATA_URL_LENGTH) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        }

        if (dataUrl.length > MAX_DATA_URL_LENGTH) {
          reject(
            new AvatarFileError("That picture is too detailed. Try a smaller one.")
          );
          return;
        }

        resolve(dataUrl);
      };

      image.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}
