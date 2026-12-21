export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function parseDateKey(value) {
  if (!isDateKey(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function formatDateKey(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('A valid date is required.');
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addCalendarDays(date, amount) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime()) || !Number.isInteger(amount)) {
    throw new RangeError('A valid date and whole number of days are required.');
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 12);
}

export function getWeekDates(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('A valid date is required.');
  }
  const mondayOffset = (date.getDay() + 6) % 7;
  const monday = addCalendarDays(date, -mondayOffset);
  return Array.from({ length: 7 }, (_, index) => addCalendarDays(monday, index));
}
