// กฎการแนบไฟล์ในแบบประเมิน GPP — pure function รันเทสต์ด้วย node --test ได้ตรง ๆ
import type {
  AssessFileKind,
  GppAnswer,
  GppAssessment,
  GppFile,
} from '@/types/api';

/** จำนวนไฟล์สูงสุดต่อข้อประเมิน (รูปและ PDF รวมกัน) */
export const MAX_ASSESS_FILES = 4;

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|svg)$/i;
const PDF_EXT = /\.pdf$/i;

export interface FileLike {
  name: string;
  type?: string;
}

/** จำแนกชนิดไฟล์ที่รองรับ ('image' | 'pdf') หรือ null ถ้าไม่รองรับ */
export function classifyAssessFile(file: FileLike): AssessFileKind | null {
  const mime = (file.type ?? '').trim().toLowerCase();
  const name = file.name.trim();
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';
  // บางระบบส่ง MIME ว่างหรือ application/octet-stream — ดูนามสกุลแทน
  if (!mime || mime === 'application/octet-stream') {
    if (PDF_EXT.test(name)) return 'pdf';
    if (IMAGE_EXT.test(name)) return 'image';
  }
  return null;
}

export interface PickResult<T extends FileLike> {
  accepted: { file: T; kind: AssessFileKind }[];
  rejected: T[];
  /** จำนวนไฟล์ที่ชนิดถูกต้องแต่เกินโควตาที่เหลือ */
  overflowCount: number;
}

/** คัดไฟล์ที่รองรับและตัดไม่ให้เกินจำนวนที่เหลือต่อข้อ */
export function selectAssessFiles<T extends FileLike>(
  picked: T[],
  currentCount: number,
  max = MAX_ASSESS_FILES,
): PickResult<T> {
  const valid: { file: T; kind: AssessFileKind }[] = [];
  const rejected: T[] = [];

  for (const file of picked) {
    const kind = classifyAssessFile(file);
    if (kind) valid.push({ file, kind });
    else rejected.push(file);
  }

  const remaining = Math.max(0, max - Math.max(0, currentCount));
  const accepted = valid.slice(0, remaining);
  const overflowCount = Math.max(0, valid.length - remaining);

  return { accepted, rejected, overflowCount };
}

/** ต่อไฟล์ใหม่เข้ากับรายการเดิมโดยคุมไม่ให้เกิน max เสมอ (กัน race จากการแนบซ้อน) */
export function appendAssessFiles(
  current: GppFile[] | undefined,
  incoming: GppFile[],
  max = MAX_ASSESS_FILES,
): { files: GppFile[]; added: number; dropped: number } {
  const base = current ?? [];
  const remaining = Math.max(0, max - base.length);
  const toAdd = incoming.slice(0, remaining);
  return {
    files: [...base, ...toAdd],
    added: toAdd.length,
    dropped: Math.max(0, incoming.length - toAdd.length),
  };
}

/** ลบไฟล์ตามลำดับโดยไม่แก้ array เดิม */
export function removeAssessFile(
  current: GppFile[] | undefined,
  index: number,
): GppFile[] {
  return (current ?? []).filter((_, i) => i !== index);
}

/** แปลงคำตอบแบบเดิม (มี photos: string[]) ให้เป็นรูปแบบ files: GppFile[] */
export function migrateGppAnswer(raw: unknown): GppAnswer {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const next: GppAnswer = {};

  if (typeof obj.level === 'number' || obj.level === 'na') {
    next.level = obj.level;
  }
  if (typeof obj.remark === 'string') {
    next.remark = obj.remark;
  }

  if (Array.isArray(obj.files)) {
    const clean: GppFile[] = [];
    for (const entry of obj.files) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      if (typeof item.name !== 'string' || !item.name) continue;
      const kind: AssessFileKind =
        item.kind === 'pdf'
          ? 'pdf'
          : item.kind === 'image'
            ? 'image'
            : PDF_EXT.test(item.name)
              ? 'pdf'
              : 'image';
      const file: GppFile = { name: item.name, kind };
      if (
        kind === 'image' &&
        typeof item.preview === 'string' &&
        item.preview.startsWith('data:image/')
      ) {
        file.preview = item.preview;
      }
      clean.push(file);
    }
    if (clean.length) next.files = clean.slice(0, MAX_ASSESS_FILES);
  } else if (Array.isArray(obj.photos)) {
    const migrated: GppFile[] = obj.photos
      .filter((p): p is string => typeof p === 'string' && p.length > 0)
      .slice(0, MAX_ASSESS_FILES)
      .map((name) => ({
        name,
        kind: PDF_EXT.test(name) ? 'pdf' : 'image',
      }));
    if (migrated.length) next.files = migrated;
  }

  return next;
}

/** แปลงร่างผลประเมิน (รองรับทั้งโครงสร้างใหม่และร่างเก่าใน sessionStorage) */
export function migrateGppAssessment(raw: unknown): GppAssessment | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawAnswers =
    obj.answers && typeof obj.answers === 'object'
      ? (obj.answers as Record<string, unknown>)
      : {};
  const answers: Record<string, GppAnswer> = {};
  for (const [itemId, ans] of Object.entries(rawAnswers)) {
    answers[itemId] = migrateGppAnswer(ans);
  }
  return {
    answers,
    summary: typeof obj.summary === 'string' ? obj.summary : '',
    internalNote: typeof obj.internalNote === 'string' ? obj.internalNote : '',
    ...(typeof obj.by === 'string' ? { by: obj.by } : {}),
    ...(typeof obj.at === 'string' ? { at: obj.at } : {}),
  };
}
