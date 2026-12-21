import Link from 'next/link';
import { StatusBadge } from '@/components/common/StatusBadge';
import { typeLabel } from '@/lib/constants';
import { methodSummary } from '@/lib/requestRules';
import { formatDate } from '@/lib/format';
import type { AccRequest } from '@/types/api';

/** คำขอรอบก่อนของร้านเดียวกัน (ผูกด้วยร้าน = เลข ขย.5) — ให้ admin/ผู้ตรวจเห็นผลและข้อสังเกตเดิมก่อนลงตรวจ */
export function ShopHistory({ past }: { past: AccRequest[] }) {
  return (
    <section className="card" aria-labelledby="shop-history-h">
      <h2 id="shop-history-h" className="font-bold">
        ประวัติร้านย้อนหลัง
      </h2>
      {past.length === 0 ? (
        <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
          ร้านนี้ยื่นคำขอครั้งแรก
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-slate-100">
          {past.map((r) => {
            const note = r.messages.at(-1);
            return (
              <li
                key={r.id}
                className="py-3 grid gap-1 sm:grid-cols-[150px_1fr_auto] sm:items-start"
              >
                <div>
                  <Link
                    href={`/requests/${r.id}`}
                    className="font-mono font-semibold"
                    style={{ color: 'var(--accent)' }}
                  >
                    {r.no}
                  </Link>
                  <p
                    className="text-xs tabular-nums"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    ยื่น {formatDate(r.submittedAt)}
                  </p>
                </div>
                <div className="min-w-0 text-sm">
                  <p className="break-words">
                    {typeLabel(r.typeIds)}
                    {r.visits?.length
                      ? ` · ตรวจ ${r.visits.length} ครั้ง (${r.visits.map(methodSummary).join(', ')})`
                      : ''}
                    {r.gppScore !== undefined && (
                      <>
                        {' · คะแนน '}
                        <span className="font-semibold tabular-nums">
                          {r.gppScore}%
                        </span>
                      </>
                    )}
                  </p>
                  {note && (
                    <p
                      className="text-xs mt-0.5 break-words line-clamp-2"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      ล่าสุด: {note.text}
                    </p>
                  )}
                </div>
                <StatusBadge status={r.status} />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
