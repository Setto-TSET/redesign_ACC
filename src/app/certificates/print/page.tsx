'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { IconPrinter } from '@tabler/icons-react';
import { CertificateSheet } from '@/components/cert/CertificateSheet';
import { AdminLayout } from '@/components/layout';
import { api } from '@/lib/api';
import type { Pharmacy } from '@/types/api';

/** พิมพ์ใบรับรองหลายร้านในงานพิมพ์เดียว (แทนการติ๊กพิมพ์ทีละใบ) */
function BatchPrint() {
  const ids = (useSearchParams().get('ids') ?? '')
    .split(',')
    .map(Number)
    .filter(Boolean);
  const key = ids.join(',');
  const [shops, setShops] = useState<Pharmacy[] | null>(null);

  useEffect(() => {
    const want = key.split(',').map(Number);
    api.pharmacies
      .list()
      .then((list) =>
        setShops(list.filter((p) => p.qualityNo && want.includes(p.id))),
      )
      .catch(() => setShops([]));
  }, [key]);

  return (
    <AdminLayout title="พิมพ์ใบรับรองหลายใบ">
      <div className="max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/certificates"
            className="inline-flex items-center min-h-10 sm:min-h-0 text-sm font-semibold"
            style={{ color: 'var(--accent)' }}
          >
            ← กลับไปรายการใบรับรอง
          </Link>
          {shops && shops.length > 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.print()}
            >
              <IconPrinter aria-hidden="true" size={16} />{' '}
              <span className="tabular-nums">{`พิมพ์ทั้งหมด ${shops.length} ใบ`}</span>
            </button>
          )}
        </div>
        {shops?.length === 0 && (
          <div className="card text-center py-12">
            <p className="font-semibold">ไม่ได้เลือกใบรับรอง</p>
          </div>
        )}
        <div className="print-batch space-y-6">
          {shops?.map((p) => (
            <CertificateSheet key={p.id} shop={p} />
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

export default function BatchPrintPage() {
  return (
    <Suspense>
      <BatchPrint />
    </Suspense>
  );
}
