'use client';

import { useState } from 'react';
import { IconPhotoOff } from '@tabler/icons-react';

interface SafePhotoProps {
  src?: string;
  alt: string;
  width: number;
  height: number;
  /** ข้อความเมื่อไม่มีพาธรูป */
  emptyText?: string;
  /** ข้อความเมื่อโหลดรูปไม่สำเร็จ */
  errorText?: string;
  /** class ของกรอบนอก (กำหนดขนาด/สัดส่วนเท่ากันทั้งตอนมีรูปและกรอบสำรอง) */
  className?: string;
}

/** แสดงรูปพร้อมกรอบสำรองขนาดเท่าเดิมเมื่อไม่มีรูปหรือโหลดไม่สำเร็จ */
export function SafePhoto({
  src,
  alt,
  width,
  height,
  emptyText = 'ยังไม่มีรูปภาพ',
  errorText = 'โหลดรูปไม่สำเร็จ',
  className = '',
}: SafePhotoProps) {
  // เก็บ src ที่โหลดพัง — ถ้า src เปลี่ยนเป็นรูปใหม่จะลองโหลดใหม่อัตโนมัติ
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasSrc = Boolean(src?.trim());
  const isError = hasSrc && failedSrc === src;

  if (!hasSrc || isError) {
    return (
      <div
        role="img"
        aria-label={`${alt} (${isError ? errorText : emptyText})`}
        className={`flex flex-col items-center justify-center gap-1.5 border border-dashed text-center px-2 ${className}`}
        style={{
          background: 'var(--bg)',
          borderColor: 'var(--border)',
          color: 'var(--ink-secondary)',
        }}
      >
        <IconPhotoOff
          aria-hidden="true"
          size={20}
          style={{ color: 'var(--ink-tertiary)' }}
        />
        <span className="text-xs font-medium leading-tight">
          {isError ? errorText : emptyText}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden border ${className}`}
      style={{
        background: 'var(--bg)',
        borderColor: 'var(--border)',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        onError={() => setFailedSrc(src ?? null)}
        className="w-full h-full object-cover block"
      />
    </div>
  );
}
