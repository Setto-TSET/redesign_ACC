import type { RequestStatus, VisitMethod } from '@/types/api';
import type { FeeRates } from '@/lib/feeRules';

// ponytail: อัตราค่าตรวจเป็นตัวเลขสมมติ — รอประกาศอัตราจริงจาก สรร.
export const defaultFeeRates: FeeRates = {
  onsite: 1500,
  online: 800,
  hybrid: 1200,
};

/** ponytail: claimed = ผู้ตรวจสรุปค่าตรวจแล้ว · paid = การเงินจ่ายแล้ว */
export type ClaimStatus = 'none' | 'claimed' | 'paid';

export const claimStatusLabels: Record<ClaimStatus, string> = {
  none: 'ยังไม่สรุป',
  claimed: 'สรุปแล้ว รอจ่าย',
  paid: 'จ่ายแล้ว',
};

/** การตรวจหนึ่งครั้งของผู้ตรวจหนึ่งคน — คำขอหนึ่งตรวจได้หลายครั้ง */
export interface FeeVisit {
  id: string;
  requestNo: string;
  pharmacy: string;
  province: string;
  requestStatus: RequestStatus;
  assessorId: number;
  /** ครั้งที่ตรวจของคำขอนี้ */
  round: number;
  method: VisitMethod;
  date: string;
  /** ค่าเดินทาง (บาท) 0 = ไม่มี */
  travel: number;
  claim: ClaimStatus;
}

export const feeVisits: FeeVisit[] = [
  {
    id: 'f1',
    requestNo: 'REQ-256909-0012',
    pharmacy: 'ร้านยาเภสัชรักษ์',
    province: 'ขอนแก่น',
    requestStatus: 'approved',
    assessorId: 2,
    round: 1,
    method: 'online',
    date: '2026-10-03',
    travel: 0,
    claim: 'paid',
  },
  {
    id: 'f2',
    requestNo: 'REQ-256909-0012',
    pharmacy: 'ร้านยาเภสัชรักษ์',
    province: 'ขอนแก่น',
    requestStatus: 'approved',
    assessorId: 2,
    round: 2,
    method: 'onsite',
    date: '2026-10-17',
    travel: 620,
    claim: 'paid',
  },
  {
    id: 'f3',
    requestNo: 'REQ-256909-0012',
    pharmacy: 'ร้านยาเภสัชรักษ์',
    province: 'ขอนแก่น',
    requestStatus: 'approved',
    assessorId: 6,
    round: 2,
    method: 'onsite',
    date: '2026-10-17',
    travel: 480,
    claim: 'claimed',
  },
  {
    id: 'f4',
    requestNo: 'REQ-256910-0031',
    pharmacy: 'ร้านยาสุขภาพดี สาขาบางนา',
    province: 'กรุงเทพมหานคร',
    requestStatus: 'committee',
    assessorId: 2,
    round: 1,
    method: 'hybrid',
    date: '2026-11-12',
    travel: 150,
    claim: 'none',
  },
  {
    id: 'f5',
    requestNo: 'REQ-256910-0031',
    pharmacy: 'ร้านยาสุขภาพดี สาขาบางนา',
    province: 'กรุงเทพมหานคร',
    requestStatus: 'committee',
    assessorId: 7,
    round: 1,
    method: 'hybrid',
    date: '2026-11-12',
    travel: 0,
    claim: 'none',
  },
  {
    id: 'f6',
    requestNo: 'REQ-256910-0044',
    pharmacy: 'ร้านยาใจดีฟาร์มา',
    province: 'เชียงใหม่',
    requestStatus: 'rejected',
    assessorId: 6,
    round: 1,
    method: 'onsite',
    date: '2026-11-05',
    travel: 900,
    claim: 'claimed',
  },
  {
    id: 'f7',
    requestNo: 'REQ-256911-0008',
    pharmacy: 'ร้านยาบ้านหมอ',
    province: 'นครราชสีมา',
    requestStatus: 'assessed',
    assessorId: 2,
    round: 1,
    method: 'onsite',
    date: '2026-12-02',
    travel: 540,
    claim: 'none',
  },
  {
    id: 'f8',
    requestNo: 'REQ-256911-0015',
    pharmacy: 'ร้านยาวังทองเภสัช',
    province: 'พิษณุโลก',
    requestStatus: 'assigned',
    assessorId: 7,
    round: 1,
    method: 'online',
    date: '2026-12-15',
    travel: 0,
    claim: 'none',
  },
];
