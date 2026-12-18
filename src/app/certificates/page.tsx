'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { IconPrinter, IconSearch } from '@tabler/icons-react';
import { CertBadge } from '@/components/common/StatusBadge';
import { AdminLayout } from '@/components/layout';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Pharmacy } from '@/types/api';

/** ร้านที่มีใบรับรอง (แทน PrintCert.aspx) — ใหม่สุดก่อน */
export default function CertificatesPage() {
  const [shops, setShops] = useState<Pharmacy[] | null>(null);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (id: number) =>
    setPicked((xs) =>
      xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id],
    );

  useEffect(() => {
    api.pharmacies
      .list()
      .then((list) =>
        setShops(
          list
            .filter((p) => p.qualityNo)
            .sort((a, b) =>
              (b.certIssued ?? '').localeCompare(a.certIssued ?? ''),
            ),
        ),
      )
      .catch(() => toast.error('โหลดรายการใบรับรองไม่สำเร็จ'));
  }, []);

  const term = q.trim();
  const rows = (shops ?? []).filter(
    (p) =>
      !term || [p.name, p.qualityNo, p.province].some((v) => v?.includes(term)),
  );

  return (
    <AdminLayout title="พิมพ์ใบรับรอง">
      <div className="max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            เลือกหลายร้านแล้วพิมพ์ในงานพิมพ์เดียว หน้าละ 1 ใบ
          </p>
          {picked.length > 0 ? (
            <Link
              href={`/certificates/print?ids=${picked.join(',')}`}
              className="btn-primary"
            >
              <IconPrinter aria-hidden="true" size={16} />{' '}
              <span className="tabular-nums">{`พิมพ์ที่เลือก ${picked.length} ใบ`}</span>
            </Link>
          ) : (
            <button type="button" className="btn-primary" disabled>
              <IconPrinter aria-hidden="true" size={16} /> พิมพ์ที่เลือก
            </button>
          )}
        </div>
        <div className="relative">
          <IconSearch
            aria-hidden="true"
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--ink-tertiary)' }}
          />
          <input
            type="search"
            name="q"
            autoComplete="off"
            className="input-field-search"
            placeholder="ค้นหาชื่อร้าน เลขรับรอง หรือจังหวัด…"
            aria-label="ค้นหาใบรับรอง"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <ul className="grid gap-3 sm:hidden">
          {rows.map((p) => (
            <li key={p.id}>
              <Link
                href={`/certificates/${p.id}`}
                className="card block !p-4 hover:!bg-slate-50"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-mono font-semibold">{p.qualityNo}</p>
                  <CertBadge status={p.certStatus} />
                </div>
                <p className="font-semibold mt-1.5 break-words">{p.name}</p>
                <p
                  className="text-xs mt-1 break-words"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {p.province}
                </p>
                <p
                  className="text-xs mt-1 tabular-nums"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  ให้ไว้ {formatDate(p.certIssued)} · หมดอายุ{' '}
                  {formatDate(p.certExpires)}
                </p>
              </Link>
            </li>
          ))}
          {shops && rows.length === 0 && (
            <li className="card text-center">ไม่พบใบรับรอง</li>
          )}
        </ul>

        <div className="card relative !p-0 overflow-x-auto hidden sm:block">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    aria-label="เลือกทั้งหมดที่แสดง"
                    checked={
                      rows.length > 0 &&
                      rows.every((p) => picked.includes(p.id))
                    }
                    onChange={(e) =>
                      setPicked(e.target.checked ? rows.map((p) => p.id) : [])
                    }
                  />
                </th>
                <th>เลขรับรอง</th>
                <th>ร้านยา</th>
                <th>ให้ไว้</th>
                <th>หมดอายุ</th>
                <th>สถานะ</th>
                <th>
                  <span className="sr-only">การทำงาน</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`เลือก ${p.qualityNo}`}
                      checked={picked.includes(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                  </td>
                  <td className="font-mono font-semibold whitespace-nowrap">
                    {p.qualityNo}
                  </td>
                  <td>
                    {p.name}
                    <span
                      className="block text-xs"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {p.province}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {formatDate(p.certIssued)}
                  </td>
                  <td className="whitespace-nowrap">
                    {formatDate(p.certExpires)}
                  </td>
                  <td className="whitespace-nowrap">
                    <CertBadge status={p.certStatus} />
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <Link
                      href={`/certificates/${p.id}`}
                      className="btn-secondary"
                    >
                      ดู / พิมพ์
                    </Link>
                  </td>
                </tr>
              ))}
              {shops && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center">
                    ไม่พบใบรับรอง
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
