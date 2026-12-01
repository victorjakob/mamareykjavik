// Single source of truth for restaurant opening hours.
//
// Mama opens at 11:30 daily. Breakfast is no longer served. Full menu until 20:30.
// Iceland runs on GMT all year, so UTC calendar dates match Reykjavík.
// Edit OPEN_HOUR / OPEN_MINUTE / CLOSE_HOUR / CLOSE_MINUTE here and every page + structured data follows.

export const OPEN_HOUR = 11;
export const OPEN_MINUTE = 30;
export const CLOSE_HOUR = 20;
export const CLOSE_MINUTE = 30;

const pad = (n) => String(n).padStart(2, "0");

function formatTime(hour, minute) {
  return `${pad(hour)}:${pad(minute)}`;
}

export function opensDisplay() {
  return formatTime(OPEN_HOUR, OPEN_MINUTE);
}

export function opensSchema() {
  return formatTime(OPEN_HOUR, OPEN_MINUTE);
}

export function closesDisplay() {
  return formatTime(CLOSE_HOUR, CLOSE_MINUTE);
}

export function closesSchema() {
  return formatTime(CLOSE_HOUR, CLOSE_MINUTE);
}

export function hoursRange() {
  return `${opensDisplay()} – ${closesDisplay()}`;
}

export function openMinutes() {
  return OPEN_HOUR * 60 + OPEN_MINUTE;
}

export function closeMinutes() {
  return CLOSE_HOUR * 60 + CLOSE_MINUTE;
}
