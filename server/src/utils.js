export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const DAY = 24 * 60 * 60 * 1000;

// Dates are handled as UTC calendar days ("YYYY-MM-DD") to avoid timezone drift.
export function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export const today = () => parseDay(new Date().toISOString().slice(0, 10));

// Every night of a stay. The check-out day itself stays free for the next guest.
export function nightsBetween(checkIn, checkOut) {
  const nights = [];
  for (let t = checkIn.getTime(); t < checkOut.getTime(); t += DAY) nights.push(new Date(t));
  return nights;
}

export function validateStay(checkInText, checkOutText, now = today()) {
  const checkIn = parseDay(checkInText);
  const checkOut = parseDay(checkOutText);
  if (!checkIn || !checkOut) throw new HttpError(400, 'Choose valid check-in and check-out dates');
  if (checkIn < now) throw new HttpError(400, 'Check-in cannot be in the past');
  if (checkOut <= checkIn) throw new HttpError(400, 'Check-out must be after check-in');
  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length > 30) throw new HttpError(400, 'A stay can be at most 30 nights');
  return { checkIn, checkOut, nights };
}

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
