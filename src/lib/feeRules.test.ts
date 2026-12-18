import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canClaim, visitTotal } from './feeRules.ts';

test('สรุปค่าตรวจได้เมื่อเข้าขบวนการรับรองแล้ว ไม่ว่าผ่านหรือไม่ผ่าน', () => {
  assert.ok(canClaim('committee'));
  assert.ok(canClaim('approved'));
  assert.ok(canClaim('rejected'));
  assert.ok(!canClaim('assigned'));
  assert.ok(!canClaim('assessed'));
  assert.ok(!canClaim('cancelled'));
});

test('ยอดเบิก = อัตราตามรูปแบบ + ค่าเดินทาง', () => {
  const rates = { onsite: 1500, online: 800, hybrid: 1200 };
  assert.equal(visitTotal(rates, { method: 'onsite', travel: 450 }), 1950);
  assert.equal(visitTotal(rates, { method: 'online', travel: 0 }), 800);
});
