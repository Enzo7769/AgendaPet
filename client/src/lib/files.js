import { GatewayError } from "../gateways/gatewayError.js";

const MAXIMUM_IMAGE_SIDE = 1800;
const MAXIMUM_FILE_BYTES = 10 * 1024 * 1024;
const JPEG_QUALITY = 0.85;

// Las fotos del celular pesan mucho: se achican antes de subirlas. También se convierten
// a JPG y se les quita la información oculta, como el lugar donde se tomaron.
async function shrinkImage(file, maximumSide) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new GatewayError("No pudimos abrir esa foto. Prueba con una JPG o PNG.");
  }
  const scale = Math.min(1, maximumSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new GatewayError("No pudimos preparar esa foto."))), "image/jpeg", JPEG_QUALITY);
  });
}

export async function prepareFile(file, maximumSide = MAXIMUM_IMAGE_SIDE) {
  const isPdf = file.type === "application/pdf";
  if (!isPdf && !file.type.startsWith("image/")) throw new GatewayError("Solo se pueden subir fotos o PDF.");
  const blob = isPdf ? file : await shrinkImage(file, maximumSide);
  if (blob.size > MAXIMUM_FILE_BYTES) throw new GatewayError("El archivo pesa más de 10 MB. Prueba con uno más liviano.");
  return { blob, name: isPdf ? file.name : file.name.replace(/\.[^.]+$/, "") + ".jpg" };
}
