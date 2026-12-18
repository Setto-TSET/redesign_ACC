// กฎค่าตรวจประเมิน — pure function รันเทสต์ด้วย node --test ได้ตรง ๆ
import type { RequestStatus, VisitMethod } from '@/types/api';

export type FeeRates = Record<VisitMethod, number>;

/** สถานะที่ถือว่าร้าน "เข้าสู่ขบวนการรับรองแล้ว" — ผ่านหรือไม่ผ่านก็ได้ */
const CERT_STAGE: RequestStatus[] = ['committee', 'approved', 'rejected'];

/** ผู้ตรวจสรุปค่าตรวจได้ก็ต่อเมื่อคำขอเข้าสู่ขบวนการรับรองแล้ว (พี่ผล 18 ธ.ค. 2569) */
export const canClaim = (status: RequestStatus) => CERT_STAGE.includes(status);

/** ยอดเบิกต่อครั้งตรวจ = อัตราตามรูปแบบตรวจ + ค่าเดินทาง */
export const visitTotal = (
  rates: FeeRates,
  v: { method: VisitMethod; travel: number },
) => rates[v.method] + v.travel;
