// Server schedule: it runs on a home PC on weekdays during working hours.
// Outside these hours the apps work without it and send changes once it is back.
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

// The server is not polled: sync runs on launch, on return
// to the app, after changes and when the network comes back. A timed retry happens only with
// pending changes and within server hours.
export const RETRY_PENDING_MS = 5 * 60_000;
