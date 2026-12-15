// ทดสอบฟังก์ชันตรวจข้อมูลใน helpers.js (ไม่ต้องใช้ฐานข้อมูล)
const test = require('node:test');
const assert = require('node:assert');
const { isDate, validateStay, validPhone, validEmail, today } = require('../helpers');

function addDays(days) {
  const d = new Date(today() + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

test('isDate: รูปแบบและวันที่ที่มีจริง', () => {
  assert.strictEqual(isDate('2026-10-26'), true);
  assert.strictEqual(isDate('2026-02-30'), false);
  assert.strictEqual(isDate('26/10/2026'), false);
  assert.strictEqual(isDate(undefined), false);
});

test('validateStay: ถูกต้อง', () => {
  assert.strictEqual(validateStay(addDays(1), addDays(3)), '');
  assert.strictEqual(validateStay(today(), addDays(1)), '');
});

test('validateStay: วันเข้าพักย้อนหลัง ไม่ผ่าน', () => {
  assert.notStrictEqual(validateStay(addDays(-1), addDays(2)), '');
});

test('validateStay: วันออกไม่หลังวันเข้า ไม่ผ่าน', () => {
  assert.notStrictEqual(validateStay(addDays(2), addDays(2)), '');
  assert.notStrictEqual(validateStay(addDays(3), addDays(2)), '');
});

test('validateStay: ไม่ส่งวันที่ ไม่ผ่าน', () => {
  assert.notStrictEqual(validateStay(undefined, undefined), '');
});

test('validPhone / validEmail', () => {
  assert.strictEqual(validPhone('081-234-5678'), true);
  assert.strictEqual(validPhone('+66812345678'), true);
  assert.strictEqual(validPhone('abc'), false);
  assert.strictEqual(validPhone('123'), false);
  assert.strictEqual(validEmail('a@b.com'), true);
  assert.strictEqual(validEmail('abc'), false);
});
