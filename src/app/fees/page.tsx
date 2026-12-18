'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { AdminLayout } from '@/components/layout';
import { PrototypeBadge } from '@/components/prototype/PrototypeBadge';
import { useAuth } from '@/contexts/AuthContext';
import { assessors } from '@/mock';
import {
  claimStatusLabels,
  defaultFeeRates,
  feeVisits,
  type ClaimStatus,
  type FeeVisit,
} from '@/mock/prototype/fees';
import { formatDate } from '@/lib/format';
import { requestStatusLabels, visitMethodLabels } from '@/lib/constants';
import { canClaim, visitTotal, type FeeRates } from '@/lib/feeRules';
import type { VisitMethod } from '@/types/api';

const baht = (n: number) => n.toLocaleString('th-TH');
const assessorName = (id: number) =>
  assessors.find((a) => a.id === id)?.name ?? `ผู้ตรวจ #${id}`;
const claimBadge: Record<ClaimStatus, string> = {
  none: 'badge-warning',
  claimed: 'badge-info',
  paid: 'badge-success',
};

/** สรุปค่าตรวจประเมิน + ค่าเดินทาง — ผู้ตรวจเห็นเฉพาะของตัวเอง, admin เห็นทั้งหมด */
export default function FeesPage() {
  const { user } = useAuth();
  const isAssessor = user?.role === 'assessor';
  const [rates, setRates] = useState<FeeRates>(defaultFeeRates);
  const [visits, setVisits] = useState<FeeVisit[]>(feeVisits);
  const [assessorFilter, setAssessorFilter] = useState('');
  const [claimFilter, setClaimFilter] = useState('');

  const rows = visits.filter(
    (v) =>
      (isAssessor
        ? v.assessorId === user?.id
        : !assessorFilter || v.assessorId === Number(assessorFilter)) &&
      (!claimFilter || v.claim === claimFilter),
  );
  const sum = (xs: FeeVisit[]) =>
    xs.reduce((s, v) => s + visitTotal(rates, v), 0);
  const patch = (id: string, p: Partial<FeeVisit>) =>
    setVisits((vs) => vs.map((v) => (v.id === id ? { ...v, ...p } : v)));

  return (
    <AdminLayout title="สรุปค่าตรวจประเมิน">
      <PrototypeBadge />
      <p className="text-sm mb-5" style={{ color: 'var(--ink-secondary)' }}>
        ผู้ตรวจสรุปค่าตรวจได้เมื่อร้านเข้าสู่ขบวนการรับรองแล้ว (รอคณะกรรมการ /
        ผ่าน / ไม่ผ่าน)
      </p>

      {!isAssessor && (
        <section className="card mb-4" aria-labelledby="rates-h">
          <h2 id="rates-h" className="font-semibold mb-3">
            อัตราค่าตรวจต่อครั้ง (บาท)
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(rates) as VisitMethod[]).map((m) => (
              <label key={m} className="block text-[13px] font-semibold">
                {visitMethodLabels[m]}
                <input
                  type="number"
                  min={0}
                  step={50}
                  name={`rate-${m}`}
                  className="input-field mt-1.5 tabular-nums"
                  value={rates[m]}
                  onChange={(e) =>
                    setRates((r) => ({ ...r, [m]: Number(e.target.value) }))
                  }
                />
              </label>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3 mb-4">
        {(['none', 'claimed', 'paid'] as ClaimStatus[]).map((c) => {
          const xs = rows.filter((v) => v.claim === c);
          return (
            <div key={c} className="card">
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                {claimStatusLabels[c]} · {xs.length} ครั้ง
              </p>
              <p className="text-2xl font-semibold tabular-nums mt-1">
                {baht(sum(xs))} บาท
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        {!isAssessor && (
          <select
            aria-label="กรองผู้ตรวจ"
            name="assessor"
            className="input-field !w-auto"
            value={assessorFilter}
            onChange={(e) => setAssessorFilter(e.target.value)}
          >
            <option value="">ผู้ตรวจทุกคน</option>
            {assessors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="กรองสถานะการเบิก"
          name="claim"
          className="input-field !w-auto"
          value={claimFilter}
          onChange={(e) => setClaimFilter(e.target.value)}
        >
          <option value="">ทุกสถานะการเบิก</option>
          {Object.entries(claimStatusLabels).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {/* ponytail: ตารางเลื่อนแนวนอนบนมือถือ — ทำ card list แบบหน้าอื่นเมื่อ flow นิ่ง */}
      <div className="card relative !p-0 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>คำขอ / ร้าน</th>
              {!isAssessor && <th>ผู้ตรวจ</th>}
              <th>ครั้งที่</th>
              <th>รูปแบบ</th>
              <th className="text-right">อัตรา</th>
              <th className="text-right whitespace-nowrap">ค่าเดินทาง</th>
              <th className="text-right">รวม</th>
              <th>สถานะคำขอ</th>
              <th>การเบิก</th>
              <th>
                <span className="sr-only">การทำงาน</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const eligible = canClaim(v.requestStatus);
              return (
                <tr key={v.id}>
                  <td>
                    <span className="font-mono font-semibold whitespace-nowrap">
                      {v.requestNo}
                    </span>
                    <span
                      className="block text-xs"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {v.pharmacy} · {v.province}
                    </span>
                  </td>
                  {!isAssessor && (
                    <td className="whitespace-nowrap">
                      {assessorName(v.assessorId)}
                    </td>
                  )}
                  <td className="whitespace-nowrap tabular-nums">
                    {v.round}
                    <span
                      className="block text-xs"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {formatDate(v.date)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {visitMethodLabels[v.method]}
                  </td>
                  <td className="text-right tabular-nums">
                    {baht(rates[v.method])}
                  </td>
                  <td className="text-right tabular-nums">
                    {isAssessor && v.claim === 'none' ? (
                      <input
                        type="number"
                        min={0}
                        step={10}
                        name={`travel-${v.id}`}
                        aria-label={`ค่าเดินทาง ${v.requestNo} ครั้งที่ ${v.round}`}
                        className="input-field !w-24 text-right tabular-nums"
                        value={v.travel}
                        onChange={(e) =>
                          patch(v.id, { travel: Number(e.target.value) })
                        }
                      />
                    ) : v.travel ? (
                      baht(v.travel)
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    {baht(visitTotal(rates, v))}
                  </td>
                  <td className="whitespace-nowrap">
                    <span
                      className={`badge ${eligible ? 'badge-success' : 'badge-warning'}`}
                    >
                      {requestStatusLabels[v.requestStatus]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    <span className={`badge ${claimBadge[v.claim]}`}>
                      {claimStatusLabels[v.claim]}
                    </span>
                  </td>
                  <td className="text-right whitespace-nowrap">
                    {isAssessor && v.claim === 'none' && (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={!eligible}
                        title={
                          eligible ? undefined : 'ร้านยังไม่เข้าขบวนการรับรอง'
                        }
                        onClick={() => {
                          patch(v.id, { claim: 'claimed' });
                          toast.success(
                            'สรุปค่าตรวจแล้ว (ต้นแบบ — ไม่ถูกเก็บ)',
                          );
                        }}
                      >
                        สรุปค่าตรวจ
                      </button>
                    )}
                    {!isAssessor && v.claim === 'claimed' && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          patch(v.id, { claim: 'paid' });
                          toast.success('บันทึกจ่ายแล้ว (ต้นแบบ — ไม่ถูกเก็บ)');
                        }}
                      >
                        บันทึกจ่ายแล้ว
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="text-center">
                  ไม่พบรายการ
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
