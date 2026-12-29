'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { IconEdit } from '@tabler/icons-react';
import { SafePhoto } from '@/components/common/SafePhoto';
import { CertBadge } from '@/components/common/StatusBadge';
import { AdminLayout } from '@/components/layout';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { formatDateLong } from '@/lib/format';
import type { Pharmacy } from '@/types/api';

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-slate-100">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
          <dt className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {k}
          </dt>
          <dd className="text-sm font-medium break-words min-w-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function MyPharmacyPage() {
  const { user } = useAuth();
  const [shop, setShop] = useState<Pharmacy | null>(null);

  useEffect(() => {
    if (user?.pharmacyId) api.pharmacies.get(user.pharmacyId).then(setShop);
  }, [user]);

  return (
    <AdminLayout title="ข้อมูลร้านของฉัน">
      {shop && (
        <div className="max-w-4xl space-y-6">
          <div
            className="card animate-stagger flex flex-wrap items-start justify-between gap-4"
            style={{ '--i': 0 } as React.CSSProperties}
          >
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold tracking-tight">
                {shop.name}
              </h2>
              <p
                className="text-sm mt-1"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ใบอนุญาต {shop.licenseNo} · {shop.province}
              </p>
              <div className="mt-3">
                <CertBadge status={shop.certStatus} />
              </div>
            </div>
            <Link href="/requests/new" className="btn-secondary gap-2">
              <IconEdit size={16} stroke={1.75} aria-hidden="true" />
              ขอเปลี่ยนแปลงข้อมูล
            </Link>
          </div>

          <p className="text-xs" style={{ color: 'var(--ink-tertiary)' }}>
            การแก้ไขข้อมูลร้านต้องยื่นเป็นคำขอเปลี่ยนแปลง เพื่อให้ สรร.
            ตรวจสอบก่อน
          </p>

          <section
            className="card animate-stagger"
            style={{ '--i': 1 } as React.CSSProperties}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h3 className="font-bold">รูปหน้าร้าน</h3>
              <span
                className="text-xs"
                style={{ color: 'var(--ink-tertiary)' }}
              >
                รูปตัวอย่างสำหรับต้นแบบ
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <figure className="space-y-2 min-w-0">
                <SafePhoto
                  src={shop.photos?.wide}
                  alt={`รูปหน้าร้านมุมกว้าง ${shop.name}`}
                  width={640}
                  height={400}
                  emptyText="ยังไม่มีรูปมุมกว้าง"
                  className="aspect-[16/10] w-full rounded-xl"
                />
                <figcaption className="flex items-center justify-between gap-2">
                  <span className="badge badge-info">มุมกว้าง</span>
                </figcaption>
              </figure>
              <figure className="space-y-2 min-w-0">
                <SafePhoto
                  src={shop.photos?.closeup}
                  alt={`รูปหน้าร้านมุมใกล้ ${shop.name}`}
                  width={640}
                  height={400}
                  emptyText="ยังไม่มีรูปมุมใกล้"
                  className="aspect-[16/10] w-full rounded-xl"
                />
                <figcaption className="flex items-center justify-between gap-2">
                  <span className="badge badge-info">มุมใกล้</span>
                </figcaption>
              </figure>
            </div>
          </section>

          <section
            className="card animate-stagger"
            style={{ '--i': 2 } as React.CSSProperties}
          >
            <h3 className="font-bold mb-2">การรับรอง</h3>
            <Rows
              rows={[
                ['เลขที่ใบรับรอง', shop.qualityNo ?? '-'],
                ['วันที่รับรอง', formatDateLong(shop.certIssued)],
                ['วันหมดอายุ', formatDateLong(shop.certExpires)],
              ]}
            />
          </section>

          <section
            className="card animate-stagger"
            style={{ '--i': 3 } as React.CSSProperties}
          >
            <h3 className="font-bold mb-2">ข้อมูลร้าน</h3>
            <Rows
              rows={[
                ['ประเภทร้าน', shop.type],
                ['ที่ตั้ง', `${shop.address} จ.${shop.province}`],
                ['ผู้รับอนุญาต', shop.licensee],
                ['เบอร์โทร', shop.phone],
                ['เวลาทำการ', shop.hours],
              ]}
            />
          </section>

          <section
            className="card animate-stagger"
            style={{ '--i': 4 } as React.CSSProperties}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h3 className="font-bold">
                เภสัชกร ({shop.pharmacists.length} คน)
              </h3>
              <span
                className="text-xs"
                style={{ color: 'var(--ink-tertiary)' }}
              >
                รูปตัวอย่างสำหรับต้นแบบ
              </span>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {shop.pharmacists.map((p) => (
                <li
                  key={p.license}
                  className="flex items-start gap-3.5 rounded-xl border p-3.5 min-w-0"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <SafePhoto
                    src={p.photo}
                    alt={`รูปตัวอย่าง ${p.name}`}
                    width={80}
                    height={80}
                    emptyText="ไม่มีรูป"
                    errorText="โหลดไม่ได้"
                    className="w-20 h-20 rounded-xl shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold break-words">
                      {p.name}
                    </p>
                    <p
                      className="text-xs font-mono break-words"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      ใบประกอบวิชาชีพ {p.license}
                    </p>
                    <p
                      className="text-xs break-words"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {p.role}
                    </p>
                    <p className="text-xs font-medium pt-0.5 break-words">
                      เวลาปฏิบัติการ: {p.hours}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
