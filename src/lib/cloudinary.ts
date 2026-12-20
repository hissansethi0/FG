/**
 * Compresses and resizes uploaded profile/banner photos using an offscreen canvas
 * so resulting data URLs remain safely compact (<= 80,000 chars) for Firestore rules.
 */
const MAX_DIMENSION = 256;
const MAX_DATA_URL_CHARS = 75000;

export async function uploadToCloudinary(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode uploaded image.'));
    image.src = rawDataUrl;
  });

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processor is unavailable in this browser.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let quality = 0.78;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > MAX_DATA_URL_CHARS && quality > 0.35) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > 79500) {
    throw new Error('Compressed image is still too large. Please pick a smaller image.');
  }

  return output;
}

export interface SitePhotoOptions {
  maxDimension?: number;
  maxChars?: number;
  preserveTransparency?: boolean;
}

/**
 * Compresses and resizes admin-uploaded branding, campus, principal, and gallery photos
 * for dynamic storage in Firebase Realtime Database (no photos stored in source code).
 */
export async function uploadSitePhoto(
  file: File,
  options: SitePhotoOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, JPEG, or WebP).');
  }

  const maxDimension = options.maxDimension ?? 1280;
  const maxChars = options.maxChars ?? 360000;
  const preserveTransparency = Boolean(options.preserveTransparency);

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the selected image.'));
    image.src = rawDataUrl;
  });

  const buildCanvas = (dimLimit: number) => {
    const scale = Math.min(1, dimLimit / Math.max(img.width || 1, img.height || 1));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processor is unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    return canvas;
  };

  let dim = maxDimension;
  let canvas = buildCanvas(dim);

  // Preserve transparency for school crests/logos when PNG/WebP fits within limit
  if (preserveTransparency && (file.type === 'image/png' || file.type === 'image/webp')) {
    const pngAttempt = canvas.toDataURL('image/png');
    if (pngAttempt.length <= maxChars) {
      return pngAttempt;
    }
    let quality = 0.88;
    while (quality >= 0.4) {
      const webpAttempt = canvas.toDataURL('image/webp', quality);
      if (webpAttempt.startsWith('data:image/webp') && webpAttempt.length <= maxChars) {
        return webpAttempt;
      }
      quality -= 0.12;
    }
    // Try smaller dimension before falling back
    const smallerCanvas = buildCanvas(Math.min(dim, 280));
    const smallerPng = smallerCanvas.toDataURL('image/png');
    if (smallerPng.length <= maxChars) {
      return smallerPng;
    }
    canvas = smallerCanvas;
  }

  for (let pass = 0; pass < 3; pass++) {
    let quality = 0.84;
    while (quality >= 0.42) {
      const webpOut = canvas.toDataURL('image/webp', quality);
      const out = webpOut.startsWith('data:image/webp')
        ? webpOut
        : canvas.toDataURL('image/jpeg', quality);
      if (out.length <= maxChars) {
        return out;
      }
      quality -= 0.12;
    }
    dim = Math.max(320, Math.round(dim * 0.72));
    canvas = buildCanvas(dim);
  }

  const finalOut = canvas.toDataURL('image/jpeg', 0.5);
  if (finalOut.length > maxChars) {
    throw new Error('Image is still too large after compression. Please use a smaller image or paste an HTTPS image link.');
  }
  return finalOut;
}


