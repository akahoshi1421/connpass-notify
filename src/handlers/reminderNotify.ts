import { gassma } from "../repository/gassma";
import { pushText } from "../api/line";

const TARGET_DAYS_BEFORE = new Set([0, 1, 3, 7]);
const TIMEZONE = "Asia/Tokyo";

const toJstDate = (iso: string): string =>
  Utilities.formatDate(new Date(iso), TIMEZONE, "yyyy-MM-dd");

const daysUntilEvent = (startedAtIso: string): number => {
  const eventDay = toJstDate(startedAtIso);
  const today = toJstDate(new Date().toISOString());
  const eventTime = Date.parse(`${eventDay}T00:00:00+09:00`);
  const todayTime = Date.parse(`${today}T00:00:00+09:00`);
  return Math.round((eventTime - todayTime) / (1000 * 60 * 60 * 24));
};

const formatStartedAt = (iso: string): string =>
  Utilities.formatDate(new Date(iso), TIMEZONE, "yyyy/MM/dd HH:mm");

const labelOf = (days: number): string => (days === 0 ? "当日" : `${days}日前`);

export const run = (): void => {
  const all = gassma.events.findMany({});
  const targets = all
    .map((e) => ({ event: e, days: daysUntilEvent(e.started_at) }))
    .filter((x) => TARGET_DAYS_BEFORE.has(x.days))
    .sort((a, b) => a.days - b.days);

  if (targets.length === 0) return;

  const body = targets
    .map(({ event, days }) =>
      [
        `[${labelOf(days)}] ${event.name}`,
        formatStartedAt(event.started_at),
        event.place,
        event.url,
      ]
        .filter((v) => v)
        .join("\n"),
    )
    .join("\n\n");

  pushText(`イベントリマインド\n\n${body}`);
};
