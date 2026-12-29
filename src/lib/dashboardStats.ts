// คำนวณสถิติหน้าหลักตามช่วงวันที่ — pure function รันเทสต์ด้วย node --test ได้ตรง ๆ
import type { AccRequest, Pharmacy } from '@/types/api';
import { isAlive, stepDays } from './requestRules.ts';

export interface DateRange {
  /** YYYY-MM-DD (ว่างได้ = ไม่จำกัดต้นช่วง) */
  from: string;
  /** YYYY-MM-DD (ว่างได้ = ไม่จำกัดท้ายช่วง) */
  to: string;
}

export interface DashboardStats {
  /** คำขอที่กำลังดำเนินการ (isAlive และ submittedAt อยู่ในช่วง) */
  activeRequests: number;
  /** จำนวนร้านไม่ซ้ำที่ยื่นคำขอในช่วง */
  submittedPharmacies: number;
  /** จำนวนร้านที่สถานะใบรับรอง 'A' และ certIssued อยู่ในช่วง */
  certifiedPharmacies: number;
  /** Lead time เฉลี่ย (วัน) ของคำขอที่ปิดแล้วซึ่งวันปิดอยู่ในช่วง (ไม่มี = 0) */
  avgLeadTimeDays: number;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** แปลง Date เป็น YYYY-MM-DD ตามเวลาท้องถิ่น (ไม่ใช้ toISOString ที่อิง UTC) */
export function formatLocalYmd(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** วันแรกถึงวันสุดท้ายของเดือนปัจจุบันตามเวลาท้องถิ่น */
export function currentMonthRange(now = new Date()): DateRange {
  const y = now.getFullYear();
  const m = now.getMonth();
  return {
    from: formatLocalYmd(new Date(y, m, 1)),
    to: formatLocalYmd(new Date(y, m + 1, 0)),
  };
}

/** ตรวจว่าวันที่ (YYYY-MM-DD หรือ ISO datetime) อยู่ในช่วงรวมวันต้นและวันท้ายหรือไม่ */
export function inDateRange(
  value: string | undefined,
  range: DateRange,
): boolean {
  if (!value) return false;
  const day = value.slice(0, 10);
  if (!YMD.test(day)) return false;

  const from = range.from.trim();
  const to = range.to.trim();
  if (from && !YMD.test(from)) return false;
  if (to && !YMD.test(to)) return false;
  if (from && to && from > to) return false;
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

/** คำนวณสถิติ 4 ช่องหน้าหลักจากช่วงวันที่ที่เลือก */
export function computeDashboardStats(
  shops: Pharmacy[],
  reqs: AccRequest[],
  range: DateRange,
): DashboardStats {
  const submittedInRange = reqs.filter((r) =>
    inDateRange(r.submittedAt, range),
  );
  const activeRequests = submittedInRange.filter((r) =>
    isAlive(r.status),
  ).length;
  const submittedPharmacies = new Set(submittedInRange.map((r) => r.pharmacyId))
    .size;
  const certifiedPharmacies = shops.filter(
    (s) => s.certStatus === 'A' && inDateRange(s.certIssued, range),
  ).length;

  const closedInRange = reqs.filter(
    (r) => !isAlive(r.status) && inDateRange(r.messages.at(-1)?.at, range),
  );
  const totalLeadDays = closedInRange.reduce((sum, r) => {
    const days = stepDays(r, '').total;
    return sum + (Number.isFinite(days) ? days : 0);
  }, 0);
  const avgLeadTimeDays = closedInRange.length
    ? Math.round(totalLeadDays / closedInRange.length)
    : 0;

  return {
    activeRequests,
    submittedPharmacies,
    certifiedPharmacies,
    avgLeadTimeDays,
  };
}
