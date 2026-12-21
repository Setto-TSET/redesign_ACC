'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Field, fieldAria, inputClass } from '@/components/common/Field';
import { certExpiry } from '@/lib/certRules';
import { focusFirstError, useFocusTrap } from '@/lib/a11y';
import { MethodSelect } from './VisitForm';
import {
  actionLabels,
  replyTemplates,
  requestStatusLabels,
} from '@/lib/constants';
import type {
  ActionInput,
  ActionResult,
  Assessor,
  RequestAction,
  RequestStatus,
  VisitMethod,
} from '@/types/api';

/** ป้ายของช่องข้อความ — action ที่ไม่อยู่ในนี้ไม่มีช่องข้อความ */
const MESSAGE_LABEL: Partial<Record<RequestAction, string>> = {
  reply: 'ข้อความถึงร้านยา',
  request_docs: 'เอกสารที่ขอเพิ่ม',
  reject: 'เหตุผลที่ไม่ผ่าน',
  cancel: 'เหตุผลที่ยกเลิก',
  override: 'เหตุผลที่แก้สถานะ',
};

/** วันนี้ตามเวลาท้องถิ่น YYYY-MM-DD */
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

const WITH_TEMPLATES: RequestAction[] = ['reply', 'request_docs'];
const DANGER: RequestAction[] = ['reject', 'cancel', 'override'];

export function ActionDialog({
  action,
  current,
  assessors,
  loads = {},
  shopProvince,
  onClose,
  onSubmit,
}: {
  action: RequestAction;
  current: RequestStatus;
  assessors: Assessor[];
  /** ผู้ตรวจ id → จำนวนนัดที่ยังไม่ส่งผล */
  loads?: Record<number, number>;
  /** จังหวัดของร้าน — เตือนเมื่อเลือกผู้ตรวจจังหวัดเดียวกัน */
  shopProvince?: string;
  onClose: () => void;
  onSubmit: (input: ActionInput) => Promise<ActionResult>;
}) {
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<RequestStatus | ''>('');
  const [methods, setMethods] = useState<Record<number, VisitMethod>>({});
  const [note, setNote] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [issued, setIssued] = useState(today);
  const [expires, setExpires] = useState(() => certExpiry(today()));
  const [error, setError] = useState<{
    field?: keyof ActionInput;
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const messageLabel = MESSAGE_LABEL[action];

  const boxRef = useRef<HTMLDivElement>(null);
  useFocusTrap(boxRef, true);
  const dirty =
    message.trim() !== '' ||
    picked.length > 0 ||
    status !== '' ||
    visitDate !== '' ||
    note.trim() !== '' ||
    issued !== today() ||
    expires !== certExpiry(today());

  /** ปิดได้เมื่อไม่ได้กำลังบันทึก — ถ้าพิมพ์ค้างไว้ถามก่อน */
  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty && !window.confirm('ทิ้งข้อความที่กรอกไว้?')) return;
    onClose();
  }, [busy, dirty, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  const errorFor = (f: keyof ActionInput) =>
    error?.field === f ? error.text : undefined;

  /** ช่องที่ action นี้แสดงจริง — error ของช่องอื่นต้องขึ้นเป็นข้อความรวม */
  const renderedFields: (keyof ActionInput)[] = [
    ...(action === 'override' ? (['status'] as const) : []),
    ...(action === 'assign' ? (['assessorIds', 'visit'] as const) : []),
    ...(action === 'approve' ? (['cert'] as const) : []),
    ...(messageLabel ? (['message'] as const) : []),
  ];
  const showGenericError =
    !!error && !(error.field && renderedFields.includes(error.field));

  const submit = async () => {
    setBusy(true);
    try {
      const res = await onSubmit({
        message,
        assessorIds: picked,
        status: status || undefined,
        ...(action === 'assign'
          ? {
              visit: {
                date: visitDate,
                methods: Object.fromEntries(
                  picked.map((id) => [id, methods[id] ?? 'onsite']),
                ),
              },
              note,
            }
          : {}),
        ...(action === 'approve' ? { cert: { no: '', issued, expires } } : {}),
      });
      if ('error' in res) {
        setError({ field: res.field, text: res.error });
        focusFirstError(boxRef.current);
      } else onClose();
    } catch {
      setError({ text: 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' });
      focusFirstError(boxRef.current);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={boxRef}
        className="modal-content max-w-lg p-6 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-title"
      >
        <h2 id="action-title" className="text-lg font-bold">
          {actionLabels[action]}
        </h2>

        <div className="mt-5 space-y-5">
          {action === 'approve' && (
            <>
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                ยืนยันว่าคำขอนี้ผ่านคณะกรรมการรับรองแล้ว
                ระบบออกเลขรับรองให้อัตโนมัติเมื่อบันทึก
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="วันที่ออกใบรับรอง" htmlFor="issued">
                  <input
                    id="issued"
                    name="issued"
                    autoComplete="off"
                    type="date"
                    className={inputClass(errorFor('cert'))}
                    value={issued}
                    onChange={(e) => setIssued(e.target.value)}
                  />
                </Field>
                <Field
                  label="วันหมดอายุ"
                  htmlFor="expires"
                  error={errorFor('cert')}
                >
                  <div className="flex gap-2">
                    <input
                      id="expires"
                      name="expires"
                      autoComplete="off"
                      type="date"
                      className={inputClass(errorFor('cert'))}
                      {...fieldAria('expires', errorFor('cert'))}
                      value={expires}
                      onChange={(e) => setExpires(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary shrink-0"
                      disabled={!issued}
                      onClick={() => setExpires(certExpiry(issued))}
                    >
                      +3 ปี
                    </button>
                  </div>
                </Field>
              </div>
            </>
          )}

          {action === 'override' && (
            <Field
              label="สถานะใหม่"
              htmlFor="status"
              error={errorFor('status')}
            >
              <select
                id="status"
                name="status"
                autoComplete="off"
                className={inputClass(errorFor('status'))}
                {...fieldAria('status', errorFor('status'))}
                value={status}
                onChange={(e) => setStatus(e.target.value as RequestStatus)}
              >
                <option value="">เลือกสถานะ</option>
                {(Object.keys(requestStatusLabels) as RequestStatus[])
                  .filter((s) => s !== current)
                  .map((s) => (
                    <option key={s} value={s}>
                      {requestStatusLabels[s]}
                    </option>
                  ))}
              </select>
            </Field>
          )}

          {action === 'assign' && (
            <fieldset>
              <legend className="block text-[13px] font-semibold text-slate-700 mb-2">
                ผู้ตรวจประเมิน
              </legend>
              <p
                className="text-xs mb-2"
                style={{ color: 'var(--ink-secondary)' }}
              >
                เลือกผู้ตรวจ แล้วกำหนดวิธีตรวจของแต่ละคน
              </p>
              <div className="space-y-2">
                {assessors.map((a) => {
                  const sameProvince =
                    !!shopProvince && a.province === shopProvince;
                  return (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <label className="flex flex-1 min-w-48 items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          name="assessorIds"
                          aria-invalid={!!errorFor('assessorIds')}
                          className="w-4 h-4 accent-[var(--accent)]"
                          checked={picked.includes(a.id)}
                          onChange={() =>
                            setPicked((p) =>
                              p.includes(a.id)
                                ? p.filter((x) => x !== a.id)
                                : [...p, a.id],
                            )
                          }
                        />
                        <span className="flex-1">
                          {a.name}
                          <span
                            className="block text-xs"
                            style={{
                              color: loads[a.id]
                                ? 'var(--warn)'
                                : 'var(--ink-tertiary)',
                            }}
                          >
                            {a.province ? `${a.province} · ` : ''}รอประเมิน{' '}
                            {loads[a.id] ?? 0} ร้าน
                          </span>
                        </span>
                        {sameProvince && (
                          <span
                            className="badge"
                            style={{
                              background: 'var(--warn-soft)',
                              color: 'var(--warn)',
                            }}
                          >
                            จังหวัดเดียวกับร้าน
                          </span>
                        )}
                      </label>
                      {picked.includes(a.id) && (
                        <MethodSelect
                          name={`method-${a.id}`}
                          label={`วิธีตรวจของ ${a.name}`}
                          value={methods[a.id] ?? 'onsite'}
                          onChange={(m) =>
                            setMethods((x) => ({ ...x, [a.id]: m }))
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              {picked.some(
                (id) =>
                  shopProvince &&
                  assessors.find((a) => a.id === id)?.province === shopProvince,
              ) && (
                <p
                  className="mt-2 text-xs rounded-lg px-3 py-2"
                  style={{
                    background: 'var(--warn-soft)',
                    color: 'var(--warn)',
                  }}
                  role="status"
                >
                  มีผู้ตรวจอยู่จังหวัดเดียวกับร้าน — ควรเลี่ยงเพื่อลด bias
                  (เลือกต่อได้ถ้าจำเป็น)
                </p>
              )}
              {errorFor('assessorIds') && (
                <p
                  className="mt-1 text-xs"
                  style={{ color: 'var(--danger)' }}
                  role="alert"
                >
                  {errorFor('assessorIds')}
                </p>
              )}
            </fieldset>
          )}

          {action === 'assign' && (
            <div className="grid gap-4">
              <Field
                label="วันนัดตรวจ"
                htmlFor="visitDate"
                error={errorFor('visit')}
              >
                <input
                  id="visitDate"
                  name="visitDate"
                  autoComplete="off"
                  type="date"
                  className={inputClass(errorFor('visit'))}
                  {...fieldAria('visitDate', errorFor('visit'))}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                />
              </Field>
              <Field label="โน้ตถึงผู้ตรวจ (ร้านไม่เห็น)" htmlFor="assignNote">
                <textarea
                  id="assignNote"
                  name="assignNote"
                  autoComplete="off"
                  rows={2}
                  placeholder="เช่น ร้านนี้ต้องดูเรื่องเวลาเภสัชกรเป็นพิเศษ…"
                  className="input-field"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </div>
          )}

          {messageLabel && (
            <Field
              label={messageLabel}
              htmlFor="message"
              error={errorFor('message')}
            >
              {WITH_TEMPLATES.includes(action) && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {replyTemplates.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="rounded-full border px-3 py-1 text-xs text-left hover:bg-slate-50"
                      style={{ borderColor: 'var(--border)' }}
                      onClick={() => setMessage((m) => (m ? `${m}\n${t}` : t))}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                id="message"
                name="message"
                autoComplete="off"
                rows={4}
                data-autofocus={action !== 'override' ? true : undefined}
                className={inputClass(errorFor('message'))}
                {...fieldAria('message', errorFor('message'))}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </Field>
          )}

          {showGenericError && error && (
            <p
              className="text-xs"
              style={{ color: 'var(--danger)' }}
              role="alert"
            >
              {error.text}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={requestClose}
          >
            ปิด
          </button>
          <button
            type="button"
            className={DANGER.includes(action) ? 'btn-danger' : 'btn-primary'}
            disabled={busy}
            onClick={submit}
          >
            {busy ? 'กำลังบันทึก…' : `ยืนยัน${actionLabels[action]}`}
          </button>
        </div>
      </div>
    </div>
  );
}
