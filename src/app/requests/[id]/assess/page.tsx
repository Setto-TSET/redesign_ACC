'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  IconAlertTriangle,
  IconChevronLeft,
  IconChevronRight,
  IconFileTypePdf,
  IconPaperclip,
  IconPhoto,
  IconX,
} from '@tabler/icons-react';
import { Field } from '@/components/common/Field';
import { AdminLayout } from '@/components/layout';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { useFocusTrap } from '@/lib/a11y';
import {
  MAX_ASSESS_FILES,
  appendAssessFiles,
  migrateGppAssessment,
  removeAssessFile,
  selectAssessFiles,
} from '@/lib/assessFiles';
import { formatDate } from '@/lib/format';
import { compressImage, kb, makeThumbnail } from '@/lib/image';
import { gppSections } from '@/lib/gppItems';
import { GPP_PASS_PERCENT, scoreGpp } from '@/lib/gppRules';
import { actionsFor, canSelfAssess, methodSummary } from '@/lib/requestRules';
import type {
  AccRequest,
  GppAnswer,
  GppAssessment,
  GppFile,
  GppItem,
  Pharmacy,
} from '@/types/api';

const levelLabels: Record<number, string> = {
  0: 'ปรับปรุง',
  1: 'พอใช้',
  2: 'ดี',
};
const empty: GppAssessment = { answers: {}, summary: '', internalNote: '' };

export default function AssessPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  // undefined = กำลังโหลด, null = ไม่พบหรือไม่มีสิทธิ์
  const [req, setReq] = useState<AccRequest | null | undefined>();
  const [shop, setShop] = useState<Pharmacy | null>(null);
  const [draft, setDraft] = useState<GppAssessment>(empty);
  const [section, setSection] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  // ร้านยาใช้หน้านี้ประเมินตนเอง ผู้ตรวจใช้บันทึกผลจริง — ร่างแยกกัน
  const isSelf = user?.role === 'pharmacy';
  const draftKey = isSelf ? `${id}-self` : id;
  const title = isSelf ? 'ประเมินตนเอง GPP' : 'ประเมิน GPP';

  // อ้างอิงร่างล่าสุดเสมอเพื่อกัน stale closure ระหว่างย่อรูป async หรือสลับหมวด
  const draftRef = useRef<GppAssessment>(empty);
  const draftKeyRef = useRef(draftKey);
  const unmountedRef = useRef(false);

  useEffect(() => {
    draftKeyRef.current = draftKey;
  }, [draftKey]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    api.requests
      .get(id, user)
      .then((r) => {
        setReq(r);
        const initial =
          api.assessmentDrafts.load(draftKey) ??
          migrateGppAssessment(isSelf ? r?.selfAssessment : undefined) ??
          empty;
        draftRef.current = initial;
        setDraft(initial);
        if (r) return api.pharmacies.get(r.pharmacyId).then(setShop);
      })
      .catch(() => {
        toast.error('โหลดคำขอไม่สำเร็จ');
        setReq(null);
      });
  }, [id, user, draftKey, isSelf]);

  if (!user || req === undefined)
    return <AdminLayout title={title}>{null}</AdminLayout>;

  const allowed =
    req &&
    (isSelf
      ? canSelfAssess(req, user)
      : actionsFor(req.status, user.role).includes('submit_assessment'));
  if (!req || !allowed)
    return (
      <AdminLayout title={title}>
        <div className="card text-center py-12">
          <p className="font-semibold">ประเมินคำขอนี้ไม่ได้</p>
          <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
            คำขอไม่ได้มอบหมายให้คุณ หรือส่งผลประเมินไปแล้ว
          </p>
          <Link href={`/requests/${id}`} className="btn-secondary mt-6">
            กลับไปรายละเอียดคำขอ
          </Link>
        </div>
      </AdminLayout>
    );

  const score = scoreGpp(gppSections, draft.answers);
  const current = gppSections[section];
  const isLast = section === gppSections.length - 1;

  // อัปเดตจากค่าล่าสุดใน draftRef เสมอ ไม่พึ่ง closure ตอน render
  const mutateDraft = (updater: (prev: GppAssessment) => GppAssessment) => {
    const next = updater(draftRef.current);
    draftRef.current = next;
    setDraft(next);
    api.assessmentDrafts.save(draftKeyRef.current, next);
    return next;
  };
  const setAnswer = (itemId: string, patch: Partial<GppAnswer>) => {
    mutateDraft((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [itemId]: { ...prev.answers[itemId], ...patch },
      },
    }));
  };
  const removeFile = (itemId: string, index: number) => {
    mutateDraft((prev) => {
      const current = prev.answers[itemId];
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [itemId]: {
            ...current,
            files: removeAssessFile(current?.files, index),
          },
        },
      };
    });
  };
  const addFiles = async (itemId: string, fileList: FileList | null) => {
    if (!fileList?.length) return;
    const targetKey = draftKeyRef.current;
    const picked = Array.from(fileList);
    const currentCount = draftRef.current.answers[itemId]?.files?.length ?? 0;
    const { accepted, rejected, overflowCount } = selectAssessFiles(
      picked,
      currentCount,
    );

    if (rejected.length > 0) {
      toast.error('รองรับเฉพาะไฟล์รูปภาพและ PDF เท่านั้น');
    }
    if (overflowCount > 0) {
      toast.error(`แนบไฟล์ได้สูงสุด ${MAX_ASSESS_FILES} ไฟล์ต่อข้อ`);
    }
    if (!accepted.length) return;

    // ย่อรูปและสร้างภาพตัวอย่างขนาดเล็ก (ห้ามส่ง PDF เข้า compressImage)
    const processed = await Promise.all(
      accepted.map(async ({ file, kind }) => {
        if (kind === 'pdf') {
          return {
            entry: { name: file.name, kind: 'pdf' } satisfies GppFile,
            compressed: false,
            before: 0,
            after: 0,
          };
        }
        try {
          const blob = await compressImage(file);
          let preview: string | undefined;
          try {
            preview = await makeThumbnail(blob);
          } catch {
            preview = undefined;
          }
          return {
            entry: {
              name: file.name,
              kind: 'image',
              ...(preview ? { preview } : {}),
            } satisfies GppFile,
            compressed: true,
            before: file.size,
            after: blob.size,
          };
        } catch {
          // รูปที่ browser อ่านไม่ได้ — แนบได้โดยแสดงชื่อไฟล์แทนภาพ
          return {
            entry: { name: file.name, kind: 'image' } satisfies GppFile,
            compressed: false,
            before: 0,
            after: 0,
          };
        }
      }),
    );

    if (unmountedRef.current || draftKeyRef.current !== targetKey) return;

    let added = 0;
    let dropped = 0;
    mutateDraft((prev) => {
      const current = prev.answers[itemId];
      const merged = appendAssessFiles(
        current?.files,
        processed.map((p) => p.entry),
      );
      added = merged.added;
      dropped = merged.dropped;
      if (added === 0) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [itemId]: { ...current, files: merged.files },
        },
      };
    });

    if (dropped > 0 && overflowCount === 0) {
      toast.error(`แนบไฟล์ได้สูงสุด ${MAX_ASSESS_FILES} ไฟล์ต่อข้อ`);
    }
    const keptImages = processed.slice(0, added).filter((p) => p.compressed);
    if (keptImages.length > 0) {
      const before = keptImages.reduce((s, p) => s + p.before, 0);
      const after = keptImages.reduce((s, p) => s + p.after, 0);
      toast.success(`บีบอัดรูปแล้ว ${kb(before)} → ${kb(after)}`);
    }
  };

  const goTo = (i: number) => {
    setSection(i);
    window.scrollTo({ top: 0 });
  };

  const trySubmit = () => {
    if (score.missing.length) {
      const first = score.missing[0];
      toast.error(
        `ยังไม่ได้ประเมิน ${score.missing.length} ข้อ (เริ่มที่ข้อ ${first})`,
      );
      goTo(gppSections.findIndex((s) => s.items.some((i) => i.id === first)));
      return;
    }
    if (isSelf) return saveSelf();
    setConfirming(true);
  };

  const saveSelf = async () => {
    const res = await api.requests.saveSelfAssessment(req.id, draft, user);
    if ('error' in res) return toast.error(res.error);
    api.assessmentDrafts.clear(draftKey);
    toast.success('บันทึกผลประเมินตนเองแล้ว');
    router.push(`/requests/${req.id}`);
  };

  const submit = async () => {
    setBusy(true);
    const res = await api.requests.act(
      req.id,
      'submit_assessment',
      { assessment: draft },
      user,
    );
    setBusy(false);
    if ('error' in res) return toast.error(res.error);
    api.assessmentDrafts.clear(draftKey);
    toast.success('ส่งผลประเมินแล้ว');
    router.push(`/requests/${req.id}`);
  };

  return (
    <AdminLayout title={title}>
      <div className="max-w-4xl space-y-5">
        <Link
          href={`/requests/${req.id}`}
          className="inline-flex items-center min-h-10 sm:min-h-0 text-sm font-semibold"
          style={{ color: 'var(--accent)' }}
        >
          ← กลับไปรายละเอียดคำขอ
        </Link>

        {/* สรุปคะแนนสด — ติดบนจอเมื่อเลื่อน */}
        <div className="card md:sticky md:top-20 z-10 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-mono text-lg font-bold">{req.no}</h2>
              <p className="text-sm font-medium">{shop?.name}</p>
              {req.visits?.length ? (
                <p
                  className="text-xs"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  นัดครั้งที่ {req.visits.length} ·{' '}
                  {methodSummary(req.visits.at(-1)!)} ·{' '}
                  {formatDate(req.visits.at(-1)!.date)}
                </p>
              ) : null}
              {!isSelf && req.assignNote && (
                <p
                  className="mt-1 text-xs rounded-lg px-2 py-1"
                  style={{
                    background: 'var(--warn-soft)',
                    color: 'var(--warn)',
                  }}
                >
                  โน้ตจาก สรร.: {req.assignNote}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-3xl font-extrabold leading-none">
                {score.percent.toFixed(2)}%
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {score.got}/{score.max} คะแนน · เกณฑ์ {GPP_PASS_PERCENT}%
              </p>
            </div>
          </div>
          <div>
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{ background: 'var(--border-light)' }}
              role="progressbar"
              aria-valuenow={score.answered}
              aria-valuemin={0}
              aria-valuemax={score.total}
              aria-label="ความคืบหน้า"
            >
              <div
                className="h-full w-full origin-left rounded-full transition-transform duration-200 motion-reduce:transition-none"
                style={{
                  transform: `scaleX(${score.answered / score.total})`,
                  background: 'var(--accent)',
                }}
              />
            </div>
            <p
              className="mt-1 text-xs"
              style={{ color: 'var(--ink-secondary)' }}
            >
              ประเมินแล้ว {score.answered}/{score.total} ข้อ ·
              บันทึกร่างอัตโนมัติ
            </p>
          </div>
          {score.criticalFails.length > 0 && (
            <p
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
              style={{
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
              }}
            >
              <IconAlertTriangle
                aria-hidden="true"
                size={16}
                className="shrink-0"
              />
              Critical Defect ได้ 0: ข้อ {score.criticalFails.join(', ')}
            </p>
          )}
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="หมวดการประเมิน"
          >
            {gppSections.map((s, i) => {
              const part = score.sections[i];
              const left = s.items.filter((it) =>
                score.missing.includes(it.id),
              ).length;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-current={i === section ? 'step' : undefined}
                  onClick={() => goTo(i)}
                  className="min-h-10 sm:min-h-0 shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                  style={
                    i === section
                      ? {
                          background: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: '#fff',
                        }
                      : {
                          borderColor: 'var(--border)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  หมวด {s.id} · {left ? `เหลือ ${left}` : `${part.percent}%`}
                </button>
              );
            })}
          </div>
        </div>

        <section className="space-y-3">
          <h3 className="text-lg font-bold">
            หมวดที่ {current.id} {current.title}
          </h3>
          {current.items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              answer={draft.answers[item.id]}
              selfLevel={
                isSelf ? undefined : req.selfAssessment?.answers[item.id]?.level
              }
              onChange={(patch) => setAnswer(item.id, patch)}
              onAddFiles={(files) => addFiles(item.id, files)}
              onRemoveFile={(index) => removeFile(item.id, index)}
            />
          ))}
        </section>

        {isLast && !isSelf && (
          <section className="card space-y-4">
            <h3 className="font-bold">สรุปผลการตรวจ</h3>
            <Field
              label="ข้อเสนอแนะถึงร้านยา"
              htmlFor="summary"
              hint="ร้านยาเห็นข้อความนี้"
            >
              <textarea
                id="summary"
                name="summary"
                autoComplete="off"
                rows={3}
                className="input-field"
                value={draft.summary}
                onChange={(e) =>
                  mutateDraft((prev) => ({ ...prev, summary: e.target.value }))
                }
              />
            </Field>
            <Field
              label="บันทึกภายใน"
              htmlFor="internal"
              hint="เห็นเฉพาะเจ้าหน้าที่ สรร. และผู้ตรวจ"
            >
              <textarea
                id="internal"
                name="internalNote"
                autoComplete="off"
                rows={3}
                className="input-field"
                value={draft.internalNote}
                onChange={(e) =>
                  mutateDraft((prev) => ({
                    ...prev,
                    internalNote: e.target.value,
                  }))
                }
              />
            </Field>
          </section>
        )}

        <div className="flex items-center justify-between gap-3 pb-8">
          <button
            type="button"
            className="btn-secondary"
            disabled={section === 0}
            onClick={() => goTo(section - 1)}
          >
            <IconChevronLeft aria-hidden="true" size={16} /> หมวดก่อนหน้า
          </button>
          {isLast ? (
            <button type="button" className="btn-primary" onClick={trySubmit}>
              {isSelf ? 'บันทึกผลประเมินตนเอง' : 'ส่งผลประเมิน'}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => goTo(section + 1)}
            >
              หมวดถัดไป <IconChevronRight aria-hidden="true" size={16} />
            </button>
          )}
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          busy={busy}
          summary={
            <>
              คะแนน {score.percent.toFixed(2)}% ({score.got}/{score.max})
              {score.criticalFails.length > 0 &&
                ` · Critical ได้ 0 จำนวน ${score.criticalFails.length} ข้อ`}
              <br />
              ส่งแล้วแก้ไขไม่ได้ คำขอจะไปรอ สรร. ตรวจสอบ
            </>
          }
          onCancel={() => setConfirming(false)}
          onConfirm={submit}
        />
      )}
    </AdminLayout>
  );
}

function ConfirmDialog({
  busy,
  summary,
  onCancel,
  onConfirm,
}: {
  busy: boolean;
  summary: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  useFocusTrap(boxRef, true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        ref={boxRef}
        className="modal-content max-w-md p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-lg font-bold">
          ส่งผลประเมิน GPP
        </h2>
        <p className="mt-3 text-sm" style={{ color: 'var(--ink-secondary)' }}>
          {summary}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={onCancel}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={busy}
            onClick={onConfirm}
          >
            ยืนยันส่งผล
          </button>
        </div>
      </div>
    </div>
  );
}

function ItemCard({
  item,
  answer,
  selfLevel,
  onChange,
  onAddFiles,
  onRemoveFile,
}: {
  item: GppItem;
  answer?: GppAnswer;
  /** คะแนนที่ร้านประเมินตนเอง (แสดงให้ผู้ตรวจเทียบ) */
  selfLevel?: number | 'na';
  onChange: (patch: Partial<GppAnswer>) => void;
  onAddFiles: (files: FileList | null) => void;
  onRemoveFile: (index: number) => void;
}) {
  const files = answer?.files ?? [];
  const full = files.length >= MAX_ASSESS_FILES;
  const options: (number | 'na')[] = [
    ...item.levels,
    ...(item.canNa ? (['na'] as const) : []),
  ];

  return (
    <article className="card space-y-3">
      <div className="flex items-start gap-3">
        <span className="font-mono text-sm font-bold shrink-0">{item.id}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-relaxed">{item.text}</p>
          <p
            className="mt-1 flex flex-wrap gap-2 text-xs"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <span>น้ำหนัก {item.weight}</span>
            {item.critical && (
              <span className="badge badge-error">Critical Defect</span>
            )}
            {selfLevel !== undefined && (
              <span className="badge badge-info">
                ร้านประเมิน:{' '}
                {selfLevel === 'na'
                  ? 'ไม่มี'
                  : `${levelLabels[selfLevel]} (${selfLevel})`}
              </span>
            )}
          </p>
        </div>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={`ระดับคะแนนข้อ ${item.id}`}
      >
        {options.map((o) => {
          const selected = answer?.level === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ level: o })}
              className="min-h-11 rounded-xl border px-4 text-sm font-semibold hover:bg-slate-50"
              style={
                selected
                  ? o === 0
                    ? {
                        background: 'var(--danger-soft)',
                        borderColor: 'var(--danger)',
                        color: 'var(--danger)',
                      }
                    : o === 'na'
                      ? {
                          background: 'var(--border-light)',
                          borderColor: 'var(--ink-tertiary)',
                          color: 'var(--ink)',
                        }
                      : {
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
              {o === 'na' ? 'ไม่มี' : `${levelLabels[o]} (${o})`}
            </button>
          );
        })}
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-start">
        <input
          className="input-field"
          name={`remark-${item.id}`}
          autoComplete="off"
          placeholder="หมายเหตุ (ถ้ามี)…"
          aria-label={`หมายเหตุข้อ ${item.id}`}
          value={answer?.remark ?? ''}
          onChange={(e) => onChange({ remark: e.target.value })}
        />
        <label
          aria-disabled={full}
          className={`btn-secondary gap-1.5 ${full ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}
        >
          <IconPaperclip aria-hidden="true" size={16} /> แนบไฟล์ ({files.length}
          /{MAX_ASSESS_FILES})
          <input
            type="file"
            name={`files-${item.id}`}
            accept="image/*,application/pdf,.pdf"
            multiple
            disabled={full}
            className="sr-only"
            onChange={(e) => {
              onAddFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2.5">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="relative flex items-center gap-2 rounded-xl border p-2 text-xs min-w-0"
              style={{
                background: 'var(--bg)',
                borderColor: 'var(--border)',
              }}
            >
              {f.kind === 'image' && f.preview ? (
                <div className="flex flex-col gap-1 w-20 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={f.preview}
                    alt={f.name}
                    width={80}
                    height={80}
                    className="w-20 h-20 rounded-lg object-cover border block"
                    style={{ borderColor: 'var(--border)' }}
                  />
                  <span
                    className="truncate text-[11px]"
                    style={{ color: 'var(--ink-secondary)' }}
                    title={f.name}
                  >
                    {f.name}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 pr-1 min-w-0">
                  {f.kind === 'pdf' ? (
                    <IconFileTypePdf
                      aria-hidden="true"
                      size={18}
                      className="shrink-0"
                      style={{ color: 'var(--danger)' }}
                    />
                  ) : (
                    <IconPhoto
                      aria-hidden="true"
                      size={18}
                      className="shrink-0"
                      style={{ color: 'var(--ink-secondary)' }}
                    />
                  )}
                  <span className="max-w-40 truncate" title={f.name}>
                    {f.name}
                  </span>
                </div>
              )}
              <button
                type="button"
                aria-label={`ลบไฟล์ ${f.name}`}
                onClick={() => onRemoveFile(i)}
                className="self-start rounded-full p-1 hover:bg-slate-200 transition-colors shrink-0"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <IconX aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
