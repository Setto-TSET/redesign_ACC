'use client';

import { useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout';
import { HomeTasks } from '@/components/home/HomeTasks';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import {
  computeDashboardStats,
  currentMonthRange,
  type DateRange,
} from '@/lib/dashboardStats';
import { roleLabels } from '@/mock';
import type { AccRequest, Pharmacy } from '@/types/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [shops, setShops] = useState<Pharmacy[]>([]);
  const [reqs, setReqs] = useState<AccRequest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [range, setRange] = useState<DateRange>(() => currentMonthRange());
  const showStats = user?.role === 'admin' || user?.role === 'superadmin';

  useEffect(() => {
    if (!showStats) return;
    let active = true;
    Promise.all([api.pharmacies.list(), api.requests.list()]).then(
      ([shopList, reqList]) => {
        if (!active) return;
        setShops(shopList);
        setReqs(reqList);
        setLoaded(true);
      },
    );
    return () => {
      active = false;
    };
  }, [showStats]);

  const stats = useMemo(() => {
    const s = computeDashboardStats(shops, reqs, range);
    // ตัวแรกคืองานที่ต้องลงมือ — แสดงเด่นสุด ที่เหลือเป็นบริบท
    return [
      { label: 'คำขอที่กำลังดำเนินการ', value: s.activeRequests },
      { label: 'ร้านที่ยื่นคำขอ', value: s.submittedPharmacies },
      { label: 'รับรองแล้ว', value: s.certifiedPharmacies },
      // lead time ยื่น→ปิดคำขอ — เป้า ~30 วัน (ระบบเดิม 100+ วัน)
      { label: 'Lead time เฉลี่ย (วัน) · เป้า 30', value: s.avgLeadTimeDays },
    ];
  }, [shops, reqs, range]);

  const reversed = Boolean(range.from && range.to && range.from > range.to);

  return (
    <AdminLayout title="หน้าหลัก">
      <div className="mb-8">
        <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
          {user && roleLabels[user.role]} · {user?.org}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight mt-1">
          สวัสดี {user?.name}
        </h2>
      </div>

      {showStats && loaded && (
        <section aria-label="สรุปสถิติตามช่วงวันที่" className="mb-6 max-w-4xl">
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="stats-from"
                className="text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ตั้งแต่วันที่
              </label>
              <input
                id="stats-from"
                name="statsFrom"
                type="date"
                autoComplete="off"
                value={range.from}
                onChange={(e) =>
                  setRange((prev) => ({ ...prev, from: e.target.value }))
                }
                className="input-field !w-auto"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="stats-to"
                className="text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ถึงวันที่
              </label>
              <input
                id="stats-to"
                name="statsTo"
                type="date"
                autoComplete="off"
                value={range.to}
                onChange={(e) =>
                  setRange((prev) => ({ ...prev, to: e.target.value }))
                }
                className="input-field !w-auto"
              />
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setRange(currentMonthRange())}
            >
              เดือนนี้
            </button>
          </div>

          {reversed && (
            <p
              role="status"
              aria-live="polite"
              className="mb-3 text-xs font-medium"
              style={{ color: 'var(--warn)' }}
            >
              วันที่เริ่มต้นมากกว่าวันที่สิ้นสุด — ปรับช่วงวันที่เพื่อดูข้อมูล
            </p>
          )}

          <dl className="card !p-0 grid divide-y divide-slate-100 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:divide-x lg:divide-y-0">
            {stats.map((s, i) => (
              <div key={s.label} className="px-6 py-5">
                <dt
                  className="text-sm"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {s.label}
                </dt>
                <dd
                  className={`mt-1.5 font-extrabold leading-none tabular-nums tracking-tight ${i === 0 ? 'text-4xl' : 'text-2xl'}`}
                  style={i === 0 ? { color: 'var(--accent)' } : undefined}
                >
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {user && <HomeTasks user={user} />}
    </AdminLayout>
  );
}
