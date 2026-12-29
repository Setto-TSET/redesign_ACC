import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ASSESS_FILES,
  appendAssessFiles,
  classifyAssessFile,
  migrateGppAssessment,
  removeAssessFile,
  selectAssessFiles,
} from './assessFiles.ts';

test('classifyAssessFile แยกรูปภาพ PDF และปฏิเสธไฟล์ชนิดอื่น', () => {
  assert.equal(
    classifyAssessFile({ name: 'front.jpg', type: 'image/jpeg' }),
    'image',
  );
  assert.equal(classifyAssessFile({ name: 'photo.heic', type: '' }), 'image');
  assert.equal(
    classifyAssessFile({ name: 'doc.pdf', type: 'application/pdf' }),
    'pdf',
  );
  assert.equal(
    classifyAssessFile({ name: 'scan.PDF', type: 'application/octet-stream' }),
    'pdf',
  );
  assert.equal(
    classifyAssessFile({ name: 'notes.txt', type: 'text/plain' }),
    null,
  );
  assert.equal(
    classifyAssessFile({
      name: 'sheet.xlsx',
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    null,
  );
  assert.equal(
    classifyAssessFile({ name: 'fake.jpg', type: 'text/plain' }),
    null,
  );
});

test('selectAssessFiles รับรูปและ PDF รวมกันไม่เกิน 4 ไฟล์ และแยกไฟล์ไม่รองรับออก', () => {
  const picked = [
    { name: 'a.jpg', type: 'image/jpeg' },
    { name: 'bad.txt', type: 'text/plain' },
    { name: 'b.png', type: 'image/png' },
    { name: 'c.pdf', type: 'application/pdf' },
    { name: 'd.webp', type: 'image/webp' },
    { name: 'e.pdf', type: 'application/pdf' },
  ];
  const res = selectAssessFiles(picked, 0);
  assert.equal(res.accepted.length, MAX_ASSESS_FILES);
  assert.deepEqual(
    res.accepted.map((x) => [x.file.name, x.kind]),
    [
      ['a.jpg', 'image'],
      ['b.png', 'image'],
      ['c.pdf', 'pdf'],
      ['d.webp', 'image'],
    ],
  );
  assert.deepEqual(
    res.rejected.map((f) => f.name),
    ['bad.txt'],
  );
  assert.equal(res.overflowCount, 1);

  // มีอยู่แล้ว 3 ไฟล์ เลือกเพิ่ม 2 ไฟล์ รับได้แค่ 1
  const partial = selectAssessFiles(
    [
      { name: 'x.jpg', type: 'image/jpeg' },
      { name: 'y.pdf', type: 'application/pdf' },
    ],
    3,
  );
  assert.equal(partial.accepted.length, 1);
  assert.equal(partial.overflowCount, 1);
});

test('appendAssessFiles และ removeAssessFile คุมโควตาไม่เกิน 4 เมื่อแนบซ้อน', () => {
  const first = appendAssessFiles(
    [
      { name: '1.jpg', kind: 'image' },
      { name: '2.jpg', kind: 'image' },
    ],
    [
      { name: '3.jpg', kind: 'image' },
      { name: '4.pdf', kind: 'pdf' },
    ],
  );
  assert.equal(first.files.length, 4);
  assert.equal(first.added, 2);
  assert.equal(first.dropped, 0);

  // รอบที่สองเสร็จทีหลังตอนครบ 4 แล้ว ต้องไม่เพิ่มเกิน
  const second = appendAssessFiles(first.files, [
    { name: '5.jpg', kind: 'image' },
  ]);
  assert.equal(second.files.length, 4);
  assert.equal(second.added, 0);
  assert.equal(second.dropped, 1);

  const afterRemove = removeAssessFile(first.files, 1);
  assert.deepEqual(
    afterRemove.map((f) => f.name),
    ['1.jpg', '3.jpg', '4.pdf'],
  );
});

test('migrateGppAssessment เปิดร่างเก่าที่มี photos (string[]) ได้ไม่พัง', () => {
  const legacy = {
    answers: {
      '1.1': {
        level: 2,
        remark: 'เรียบร้อย',
        photos: ['a.jpg', 'doc.pdf'],
      },
      '1.2': {
        level: 'na',
        files: [
          {
            name: 'thumb.webp',
            kind: 'image',
            preview: 'data:image/webp;base64,AAA',
          },
        ],
      },
    },
    summary: 'ดีมาก',
    internalNote: 'ภายใน',
  };
  const migrated = migrateGppAssessment(legacy);
  assert.ok(migrated);
  assert.deepEqual(migrated.answers['1.1'], {
    level: 2,
    remark: 'เรียบร้อย',
    files: [
      { name: 'a.jpg', kind: 'image' },
      { name: 'doc.pdf', kind: 'pdf' },
    ],
  });
  assert.deepEqual(migrated.answers['1.2'], {
    level: 'na',
    files: [
      {
        name: 'thumb.webp',
        kind: 'image',
        preview: 'data:image/webp;base64,AAA',
      },
    ],
  });
  assert.equal(migrateGppAssessment(null), null);
});
