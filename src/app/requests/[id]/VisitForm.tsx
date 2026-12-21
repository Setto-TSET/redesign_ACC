'use client';

import { useState } from 'react';
import { Field, fieldAria, inputClass } from '@/components/common/Field';
import { visitMethodLabels } from '@/lib/constants';
import type { ActionResult, Assessor, Visit, VisitMethod } from '@/types/api';

const METHODS = Object.keys(visitMethodLabels) as VisitMethod[];

/** ตัวเลือกวิธีตรวจของผู้ตรวจหนึ่งคน */
export function MethodSelect({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: VisitMethod;
  onChange: (m: VisitMethod) => void;
}) {
  return (
    <select
      name={name}
      aria-label={label}
      className="input-field !w-auto !py-1 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value as VisitMethod)}
    >
      {METHODS.map((m) => (
        <option key={m} value={m}>
          {visitMethodLabels[m]}
        </option>
      ))}
    </select>
  );
}

/** เพิ่มนัดตรวจซ้ำ (เช่น ครั้งแรก Online ครั้งสองลงพื้นที่) */
export function VisitForm({
  assessors,
  onSubmit,
}: {
  /** ผู้ตรวจของคำขอนี้ */
  assessors: Assessor[];
  onSubmit: (v: Visit) => Promise<ActionResult>;
}) {
  const [date, setDate] = useState('');
  const [methods, setMethods] = useState<Record<number, VisitMethod>>(() =>
    Object.fromEntries(assessors.map((a) => [a.id, 'onsite'])),
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="rounded-xl border p-4 space-y-3"
      style={{ borderColor: 'var(--border)' }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await onSubmit({ date, methods });
        setBusy(false);
        if ('error' in res) setError(res.error);
        else {
          setDate('');
          setError('');
        }
      }}
    >
      <h4 className="font-semibold text-sm">เพิ่มนัดตรวจครั้งถัดไป</h4>
      <Field label="วันนัดตรวจ" htmlFor="nextVisitDate" error={error}>
        <input
          id="nextVisitDate"
          name="nextVisitDate"
          type="date"
          autoComplete="off"
          className={inputClass(error)}
          {...fieldAria('nextVisitDate', error)}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>
      <ul className="space-y-2">
        {assessors.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex-1 min-w-0">{a.name}</span>
            <MethodSelect
              name={`nextMethod-${a.id}`}
              label={`วิธีตรวจของ ${a.name}`}
              value={methods[a.id] ?? 'onsite'}
              onChange={(m) => setMethods((x) => ({ ...x, [a.id]: m }))}
            />
          </li>
        ))}
      </ul>
      <button type="submit" className="btn-secondary" disabled={busy}>
        {busy ? 'กำลังบันทึก…' : 'เพิ่มนัดตรวจ'}
      </button>
    </form>
  );
}
