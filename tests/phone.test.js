import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPhone, isValidPhone, phoneDigits } from '../src/utils/phone.js';

test('formatPhone: белорусский номер по мере ввода', () => {
  assert.equal(formatPhone(''), '');
  assert.equal(formatPhone('375'), '+375');
  assert.equal(formatPhone('3752'), '+375 (2');
  assert.equal(formatPhone('37529'), '+375 (29');
  assert.equal(formatPhone('375291'), '+375 (29) 1');
  assert.equal(formatPhone('375291234567'), '+375 (29) 123-45-67');
  assert.equal(formatPhone('3752912345678999'), '+375 (29) 123-45-67');
});

test('formatPhone: «80…» превращается в +375', () => {
  assert.equal(formatPhone('80291234567'), '+375 (29) 123-45-67');
});

test('formatPhone: Backspace не застревает на разделителе', () => {
  // удалили ")" из «+375 (29) 1» → «+375 (29 1» — цифры те же, строка без хвостовых разделителей
  assert.equal(formatPhone('+375 (29'), '+375 (29');
  assert.equal(formatPhone('+375 (29) 12'), '+375 (29) 12');
});

test('formatPhone: другие страны', () => {
  assert.equal(formatPhone('+7 999 123 45 67'), '+79991234567');
});

test('isValidPhone', () => {
  assert.equal(isValidPhone('+375 (29) 123-45-67'), true);
  assert.equal(isValidPhone('+375 (29) 123-45'), false);
  assert.equal(isValidPhone('+79991234567'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidPhone(undefined), false);
  assert.equal(phoneDigits('+375 (29)'), '37529');
});
