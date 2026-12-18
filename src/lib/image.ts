// บีบอัดรูปฝั่ง browser ก่อนอัปโหลด — ต้นเหตุ disk เต็มของระบบเดิมคือเก็บรูปขนาดเต็ม (~30-40 รูปต่อการประเมิน)
const MAX_SIDE = 1600;
const QUALITY = 0.8;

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

export const kb = (n: number) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(n / 1024)} KB`;
