import { isFutureDate, isValidDateString } from '../utils/dateUtils.js';

export const SLOT_LABELS = {
  MORNING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export const VALID_SLOTS = Object.keys(SLOT_LABELS);

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id) {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

export function validateReadingInput(body) {
  const errors = [];

  const date = typeof body?.date === 'string' ? body.date.trim() : '';
  const slot = typeof body?.slot === 'string' ? body.slot.trim() : '';
  const rawValue = body?.value;

  if (!date) {
    errors.push({ field: 'date', message: 'Date is required.' });
  } else if (!isValidDateString(date)) {
    errors.push({ field: 'date', message: 'Date must be a valid YYYY-MM-DD date.' });
  } else if (isFutureDate(date)) {
    errors.push({ field: 'date', message: 'Date cannot be in the future.' });
  }

  if (!slot) {
    errors.push({ field: 'slot', message: 'Time slot is required.' });
  } else if (!VALID_SLOTS.includes(slot)) {
    errors.push({
      field: 'slot',
      message: 'Time slot must be MORNING, AFTER_BREAKFAST, AFTER_LUNCH, or AFTER_DINNER.',
    });
  }

  let parsedValue = null;
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    errors.push({ field: 'value', message: 'Please enter a glucose value.' });
  } else if (typeof rawValue === 'boolean') {
    errors.push({ field: 'value', message: 'Value must be between 40 and 600 mg/dl.' });
  } else {
    const num = Number(rawValue);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      errors.push({ field: 'value', message: 'Value must be between 40 and 600 mg/dl.' });
    } else {
      parsedValue = num;
    }
  }

  return {
    errors,
    value: {
      date,
      slot,
      value: parsedValue,
    },
  };
}
