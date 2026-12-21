'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { IconFilePlus, IconSearch } from '@tabler/icons-react';
import { AdminLayout } from '@/components/layout';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { requestTypes, typeLabel } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { isAlive } from '@/lib/requestRules';
import { useQueryState } from '@/lib/useQueryState';
import type { AccRequest, Pharmacy, RequestStatus } from '@/types/api';

const GROUP_KEYS = ['all', 'active', 'need_docs', 'closed'] as const;
type GroupKey = (typeof GROUP_KEYS)[number];

const groups: {
  key: GroupKey;
  label: string;
  match: (s: RequestStatus) => boolean;
}[] = [
  { key: 'all', label: 'ทั้งหมด', match: () => true },
  {
    key: 'active',
    label: 'กำลังดำเนินการ',
    match: (s) => isAlive(s) && s !== 'need_docs',
  },
  {
    key: 'need_docs',
    label: 'ต้องส่งเอกสารเพิ่ม',
    match: (s) => s === 'need_docs',
  },
  { key: 'closed', label: 'เสร็จสิ้น', match: (s) => !isAlive(s) },
];

function RequestsList() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AccRequest[] | null>(null);
  const [shops, setShops] = useState<Record<number, Pharmacy>>({});
  const [q, setQ] = useQueryState<string>('q', '');
  const [group, setGroup] = useQueryState<GroupKey>('group', 'all', GROUP_KEYS);
  // local input state: filter instantly, write to the URL only after typing pauses
  const [query, setQuery] = useState(q);
  // sync from URL on external change (back/forward) — adjust state during render
  const [prevQ, setPrevQ] = useState(q);
  const [written, setWritten] = useState<string | null>(null);
  if (q !== prevQ) {
    setPrevQ(q);
    // skip our own echo so in-flight typing is kept; adopt only back/forward changes
    if (q !== written) setQuery(q);
  }
  useEffect(() => {
    if (query === q) return;
    const t = setTimeout(() => {
      setWritten(query);
      setQ(query);
    }, 300);
    return () => clearTimeout(t);
  }, [query, q, setQ]);
  const isPharmacy = user?.role === 'pharmacy';
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [typeId, setTypeId] = useState('');
  const [assigned, setAssigned] = useState<'' | 'yes' | 'no'>('');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.requests.list(
        isPharmacy
          ? { pharmacyId: user.pharmacyId }
          : user.role === 'assessor'
            ? { assessorId: user.id }
            : {},
      ),
      api.pharmacies.list(),
    ]).then(([reqs, list]) => {
      setRows(reqs);
      setShops(Object.fromEntries(list.map((p) => [p.id, p])));
    });
  }, [user, isPharmacy]);

  const all = rows ?? [];
  const match = groups.find((g) => g.key === group)!.match;
  const term = query.trim().toLowerCase();
  const day = (iso: string) => iso.slice(0, 10);
  const visible = all.filter(
    (r) =>
      match(r.status) &&
      (!from || day(r.submittedAt) >= from) &&
      (!to || day(r.submittedAt) <= to) &&
      (!typeId || r.typeIds.includes(Number(typeId))) &&
      (!assigned || r.assessorIds.length > 0 === (assigned === 'yes')) &&
      (!term ||
        [
          r.no,
          shops[r.pharmacyId]?.name,
          shops[r.pharmacyId]?.licenseNo,
          shops[r.pharmacyId]?.qualityNo,
        ].some((v) => v?.toLowerCase().includes(term))),
  );

  return (
    <AdminLayout title="คำขอรับรอง">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
            {isPharmacy
              ? 'คำขอทั้งหมดของร้านคุณ'
              : user?.role === 'assessor'
                ? 'คำขอที่คุณได้รับมอบหมาย'
                : 'คำขอจากร้านยาทุกร้าน'}
          </p>
        </div>
        {isPharmacy && (
          <Link href="/requests/new" className="btn-primary gap-2">
            <IconFilePlus aria-hidden="true" size={18} stroke={1.75} />
            ยื่นคำขอใหม่
          </Link>
        )}
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="relative">
            <IconSearch
              aria-hidden="true"
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--ink-tertiary)' }}
            />
            <input
              type="search"
              name="q"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field !pl-10"
              placeholder={
                isPharmacy
                  ? 'ค้นหาเลขที่คำขอ…'
                  : 'ค้นหาเลขที่คำขอ ชื่อร้าน เลข ขย.5 หรือเลขใบรับรอง…'
              }
              aria-label="ค้นหาคำขอ"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => {
              const on = g.key === group;
              return (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setGroup(g.key)}
                  className="min-h-10 sm:min-h-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors hover:bg-slate-50"
                  style={
                    on
                      ? {
                          background: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }
                      : {
                          borderColor: 'var(--border)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  {g.label} (
                  <span className="tabular-nums">
                    {all.filter((r) => g.match(r.status)).length}
                  </span>
                  )
                </button>
              );
            })}
          </div>
          {!isPharmacy && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-[13px] font-semibold">
                ยื่นตั้งแต่
                <input
                  type="date"
                  name="from"
                  className="input-field mt-1"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label className="text-[13px] font-semibold">
                ถึง
                <input
                  type="date"
                  name="to"
                  className="input-field mt-1"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
              <label className="text-[13px] font-semibold">
                ประเภทคำขอ
                <select
                  name="type"
                  className="input-field mt-1"
                  value={typeId}
                  onChange={(e) => setTypeId(e.target.value)}
                >
                  <option value="">ทุกประเภท</option>
                  {requestTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[13px] font-semibold">
                มอบหมายผู้ตรวจ
                <select
                  name="assigned"
                  className="input-field mt-1"
                  value={assigned}
                  onChange={(e) =>
                    setAssigned(e.target.value as '' | 'yes' | 'no')
                  }
                >
                  <option value="">ทั้งหมด</option>
                  <option value="yes">มอบหมายแล้ว</option>
                  <option value="no">ยังไม่มอบหมาย</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {rows && visible.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-semibold">ไม่พบคำขอ</p>
            <p
              className="text-sm mt-1"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {all.length === 0 && isPharmacy
                ? 'ร้านคุณยังไม่เคยยื่นคำขอ'
                : 'ลองเปลี่ยนคำค้นหรือตัวกรอง'}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>เลขที่คำขอ</th>
                    {!isPharmacy && <th>ร้านยา</th>}
                    <th>ประเภท</th>
                    <th>วันที่ยื่น</th>
                    <th>สถานะ</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r, i) => (
                    <tr
                      key={r.id}
                      className="animate-stagger"
                      style={{ '--i': Math.min(i, 7) } as React.CSSProperties}
                    >
                      <td>
                        <Link
                          href={`/requests/${r.id}`}
                          className="font-mono font-semibold hover:underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          {r.no}
                        </Link>
                      </td>
                      {!isPharmacy && (
                        <td className="!text-slate-800 font-medium">
                          {shops[r.pharmacyId]?.name}
                        </td>
                      )}
                      <td>{typeLabel(r.typeIds)}</td>
                      <td className="tabular-nums">
                        {formatDate(r.submittedAt)}
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="md:hidden divide-y divide-slate-100">
              {visible.map((r, i) => (
                <li
                  key={r.id}
                  className="animate-stagger"
                  style={{ '--i': Math.min(i, 7) } as React.CSSProperties}
                >
                  <Link
                    href={`/requests/${r.id}`}
                    className="block px-4 py-4 hover:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-mono text-sm font-semibold">
                        {r.no}
                      </span>
                      <StatusBadge status={r.status} />
                    </div>
                    {!isPharmacy && (
                      <p className="mt-1 text-sm font-medium">
                        {shops[r.pharmacyId]?.name}
                      </p>
                    )}
                    <p
                      className="mt-1 text-xs"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {typeLabel(r.typeIds)} · {formatDate(r.submittedAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

// useSearchParams ต้องอยู่ใต้ Suspense ในหน้า static ของ Next 16
export default function RequestsPage() {
  return (
    <Suspense fallback={null}>
      <RequestsList />
    </Suspense>
  );
}
