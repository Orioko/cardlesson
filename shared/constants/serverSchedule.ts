// Times are in the device time zone (the server and the user share one).
// A schedule change goes here and into backend/deploy/windows/cardlesson-pc.env.
export const SERVER_SCHEDULE = {
  weekdays: [1, 2, 3, 4, 5], // Mon–Fri (0 is Sunday, as in Date.getDay)
  fromHour: 10,
  toHour: 20,
} as const;

export const isWithinServerHours = (date: Date = new Date()): boolean => {
  const hour = date.getHours();
  return (
    (SERVER_SCHEDULE.weekdays as readonly number[]).includes(date.getDay()) &&
    hour >= SERVER_SCHEDULE.fromHour &&
    hour < SERVER_SCHEDULE.toHour
  );
};

const pad = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

export const SERVER_HOURS_LABEL = {
  from: pad(SERVER_SCHEDULE.fromHour),
  to: pad(SERVER_SCHEDULE.toHour),
};

export const RETRY_PENDING_MS = 5 * 60_000;
