import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AccRequest, Pharmacy } from '@/types/api';
import {
  computeDashboardStats,
  currentMonthRange,
  inDateRange,
} from './dashboardStats.ts';

const makeShop = (patch: Partial<Pharmacy> & { id: number }): Pharmacy => ({
  name: `ร้าน ${patch.id}`,
  licenseNo: `กท.${patch.id}/2566`,
  type: 'ร้านยาเดี่ยว',
  address: '1 ถ.ตัวอย่าง',
  province: 'กรุงเทพมหานคร',
  licensee: 'ภก.ตัวอย่าง',
  phone: '02-000-0000',
  certStatus: 'N',
  hours: '08:00–20:00',
  pharmacists: [],
  ...patch,
});

const makeReq = (
  patch: Partial<AccRequest> & {
    id: string;
    pharmacyId: number;
    submittedAt: string;
    status: AccRequest['status'];
  },
): AccRequest => ({
  no: `NEW-69000${patch.id}`,
  typeIds: [1],
  applicant: {
    firstName: 'ก',
    lastName: 'ข',
    email: 'a@b.co',
    phone: '0810000000',
    lineId: '',
    relation: 1,
    relationOther: '',
  },
  docs: [],
  messages: [{ from: 'ระบบ', at: patch.submittedAt, text: 'ได้รับคำขอแล้ว' }],
  assessorIds: [],
  payments: [],
  ...patch,
});

test('currentMonthRange คืนวันแรกถึงวันสุดท้ายตามเวลาท้องถิ่น (รวมปีอธิกสุรทิน)', () => {
  assert.deepEqual(currentMonthRange(new Date(2026, 11, 29, 0, 15, 0)), {
    from: '2026-12-01',
    to: '2026-12-31',
  });
  assert.deepEqual(currentMonthRange(new Date(2024, 1, 10, 23, 59, 0)), {
    from: '2024-02-01',
    to: '2024-02-29',
  });
  assert.deepEqual(currentMonthRange(new Date(2026, 0, 1, 0, 0, 1)), {
    from: '2026-01-01',
    to: '2026-01-31',
  });
});

test('inDateRange รวมวันต้นและวันท้าย และจัดการช่วงว่างหรือกลับหัวอย่างปลอดภัย', () => {
  const dec = { from: '2026-12-01', to: '2026-12-31' };
  assert.equal(inDateRange('2026-12-01T00:00:00', dec), true);
  assert.equal(inDateRange('2026-12-31T23:59:59', dec), true);
  assert.equal(inDateRange('2026-11-30T23:59:59', dec), false);
  assert.equal(inDateRange('2027-01-01T00:00:00', dec), false);
  assert.equal(inDateRange(undefined, dec), false);
  // from > to ต้องไม่ตรงกับวันใดเลย
  assert.equal(
    inDateRange('2026-12-15', { from: '2026-12-31', to: '2026-12-01' }),
    false,
  );
  // ปล่อยว่างด้านเดียวหรือทั้งสองด้าน
  assert.equal(inDateRange('2026-12-15', { from: '', to: '2026-12-31' }), true);
  assert.equal(inDateRange('2026-12-15', { from: '2026-12-01', to: '' }), true);
  assert.equal(inDateRange('2026-12-15', { from: '', to: '' }), true);
});

test('computeDashboardStats คิดครบ 4 ช่องตามช่วง รวมร้านไม่ซ้ำและวันปิดคำขอ', () => {
  const shops: Pharmacy[] = [
    makeShop({ id: 1, certStatus: 'A', certIssued: '2026-12-01' }),
    makeShop({ id: 2, certStatus: 'A', certIssued: '2026-12-31' }),
    makeShop({ id: 3, certStatus: 'E', certIssued: '2026-12-15' }),
    makeShop({ id: 4, certStatus: 'A', certIssued: '2026-11-30' }),
  ];
  const reqs: AccRequest[] = [
    // ร้าน 1 ยื่น 2 คำขอใน ธ.ค. (1 ค้าง, 1 ปิดใน ธ.ค. ใช้เวลา 10 วัน)
    makeReq({
      id: '1',
      pharmacyId: 1,
      submittedAt: '2026-12-01T09:00:00',
      status: 'doc_review',
    }),
    makeReq({
      id: '2',
      pharmacyId: 1,
      submittedAt: '2026-12-05T09:00:00',
      status: 'approved',
      messages: [
        { from: 'ระบบ', at: '2026-12-05T09:00:00', text: 'ยื่น' },
        { from: 'สรร.', at: '2026-12-15T09:00:00', text: 'ผ่าน' },
      ],
    }),
    // ร้าน 2 ยื่น พ.ย. แต่ปิดใน ธ.ค. ใช้เวลา 20 วัน → นับใน lead time แต่ไม่นับยื่นใน ธ.ค.
    makeReq({
      id: '3',
      pharmacyId: 2,
      submittedAt: '2026-11-20T09:00:00',
      status: 'cancelled',
      messages: [
        { from: 'ระบบ', at: '2026-11-20T09:00:00', text: 'ยื่น' },
        { from: 'ร้าน', at: '2026-12-10T09:00:00', text: 'ยกเลิก' },
      ],
    }),
    // ร้าน 3 ยื่นใน ธ.ค. วันสุดท้ายและค้างอยู่
    makeReq({
      id: '4',
      pharmacyId: 3,
      submittedAt: '2026-12-31T18:00:00',
      status: 'submitted',
    }),
  ];

  const stats = computeDashboardStats(shops, reqs, {
    from: '2026-12-01',
    to: '2026-12-31',
  });
  assert.deepEqual(stats, {
    activeRequests: 2,
    submittedPharmacies: 2, // ร้าน 1 (2 คำขอนับ 1) + ร้าน 3
    certifiedPharmacies: 2, // ร้าน 1 (1 ธ.ค.) + ร้าน 2 (31 ธ.ค.)
    avgLeadTimeDays: 15, // (10 + 20) / 2
  });
});

test('ช่วงที่ไม่มีข้อมูล หรือ from > to คืน 0 ทุกช่องและไม่มี NaN', () => {
  const shops = [
    makeShop({ id: 1, certStatus: 'A', certIssued: '2026-12-10' }),
  ];
  const reqs = [
    makeReq({
      id: '1',
      pharmacyId: 1,
      submittedAt: '2026-12-10T10:00:00',
      status: 'approved',
      messages: [
        { from: 'ระบบ', at: '2026-12-10T10:00:00', text: 'ยื่น' },
        { from: 'สรร.', at: '2026-12-20T10:00:00', text: 'ผ่าน' },
      ],
    }),
  ];

  const emptyRange = computeDashboardStats(shops, reqs, {
    from: '2025-01-01',
    to: '2025-01-31',
  });
  assert.deepEqual(emptyRange, {
    activeRequests: 0,
    submittedPharmacies: 0,
    certifiedPharmacies: 0,
    avgLeadTimeDays: 0,
  });

  const reversedRange = computeDashboardStats(shops, reqs, {
    from: '2026-12-31',
    to: '2026-12-01',
  });
  assert.deepEqual(reversedRange, {
    activeRequests: 0,
    submittedPharmacies: 0,
    certifiedPharmacies: 0,
    avgLeadTimeDays: 0,
  });
  for (const v of Object.values(reversedRange)) {
    assert.equal(Number.isNaN(v), false);
  }
});
