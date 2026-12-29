// บีบอัดรูปฝั่ง browser ก่อนอัปโหลด — ต้นเหตุ disk เต็มของระบบเดิมคือเก็บรูปขนาดเต็ม (~30-40 รูปต่อการประเมิน)
const MAX_SIDE = 1600;
const QUALITY = 0.8;
const THUMB_MAX_SIDE = 240;
const THUMB_QUALITY = 0.72;

/** ย่อด้านยาวสุดไม่เกิน 1600px และแปลงเป็น WebP (browser ที่ไม่รองรับจะได้ JPEG) */
export async function compressImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const out = await new Promise<Blob | null>((ok) =>
    canvas.toBlob(ok, 'image/webp', QUALITY),
  );
  // ไฟล์เล็กอยู่แล้ว — ใช้ของเดิม
  return out && out.size < file.size ? out : file;
}

/** สร้าง data URL ภาพย่อขนาดเล็ก (ด้านยาวไม่เกิน 240px) เพื่อแสดงตัวอย่างและเก็บใน sessionStorage */
export async function makeThumbnail(
  file: File | Blob,
  maxSide = THUMB_MAX_SIDE,
): Promise<string> {
  const bmp = await createImageBitmap(file);
  try {
    const longest = Math.max(bmp.width, bmp.height) || 1;
    const scale = Math.min(1, maxSide / longest);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d context unavailable');
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', THUMB_QUALITY);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/jpeg', THUMB_QUALITY);
  } finally {
    bmp.close();
  }
}

export const kb = (n: number) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(n / 1024)} KB`;
