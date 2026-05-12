
import { Area } from 'react-easy-crop';

export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous'); 
    image.src = url;
  });

export async function getCroppedAndFilteredImg(
  imageSrc: string,
  crop: Area,
  rotation: number,
  brightness: number,
  contrast: number,
  saturation: number = 100,
  blurAmount: number = 0
): Promise<{ base64: string; mimeType: string; previewUrl: string; canvas: HTMLCanvasElement; }> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not get canvas context');
  }

  canvas.width = crop.width;
  canvas.height = crop.height;

  // Áp dụng bộ lọc tổng hợp
  ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blurAmount}px)`;

  ctx.translate(crop.width / 2, crop.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-crop.x - crop.width / 2, -crop.y - crop.height / 2);

  ctx.drawImage(image, 0, 0);

  const mimeType = 'image/png';
  const previewUrl = canvas.toDataURL(mimeType);
  const base64 = previewUrl.split(',')[1];
  
  return { base64, mimeType, previewUrl, canvas };
}

export async function compositeImages(
  backgroundSrc: string,
  foregroundSrc: string
): Promise<{ base64: string; previewUrl: string; }> {
  const [bgImg, fgImg] = await Promise.all([createImage(backgroundSrc), createImage(foregroundSrc)]);
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');
  
  canvas.width = bgImg.width;
  canvas.height = bgImg.height;
  
  ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
  
  const safeWidth = canvas.width * 0.9;
  const safeHeight = canvas.height * 0.9;
  const fgAspectRatio = fgImg.width / fgImg.height;

  let fgDrawWidth = safeWidth;
  let fgDrawHeight = fgDrawWidth / fgAspectRatio;

  if (fgDrawHeight > safeHeight) {
    fgDrawHeight = safeHeight;
    fgDrawWidth = fgDrawHeight * fgAspectRatio;
  }
  
  const x = (canvas.width - fgDrawWidth) / 2;
  const y = (canvas.height * 0.97) - fgDrawHeight; 

  ctx.drawImage(fgImg, x, y, fgDrawWidth, fgDrawHeight);
  
  const previewUrl = canvas.toDataURL('image/png');
  const base64 = previewUrl.split(',')[1];
  
  return { base64, previewUrl };
}
