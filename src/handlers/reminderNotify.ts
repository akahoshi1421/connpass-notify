import { gassma } from "../repository/gassma";
import { pushText } from "../api/line";

const TARGET_DAYS_BEFORE = [0, 1, 3, 7];
const TIMEZONE = "Asia/Tokyo";
const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * 今日 (JST) から N 日後の 00:00 JST を JS Date で返す。
 * @param daysFromToday 今日からの日数
 * @returns 該当日の JST 0時を表す Date
 */
const jstMidnight = (daysFromToday: number): Date => {
  const ms = Date.now() + daysFromToday * DAY_MS;
  const dateStr = Utilities.formatDate(new Date(ms), TIMEZONE, "yyyy-MM-dd");
  return new Date(`${dateStr}T00:00:00+09:00`);
};

/**
 * Date を JST の `yyyy/MM/dd HH:mm` 形式に整形する。
 * @param d Date オブジェクト
 * @returns JST 表記の日時文字列
 */
const formatStartedAt = (d: Date): string =>
  Utilities.formatDate(d, TIMEZONE, "yyyy/MM/dd HH:mm");

/**
 * 日数差を表示用ラベルに変換する。
 * @param days 開催日までの日数差
 * @returns `当日` または `N日前`
 */
const labelOf = (days: number): string => (days === 0 ? "当日" : `${days}日前`);

/**
 * リマインド通知のメイン処理。
 * `events` シートから開催日 (JST) が当日 / 1日前 / 3日前 / 7日前のイベントを
 * `where: { OR: [{ started_at: { gte: ..., lt: ... } }, ...] }` で直接絞り込み、
 * まとめて LINE で送信する。
 */
export const run = (): void => {
  const targets = TARGET_DAYS_BEFORE.map((d) => ({
    days: d,
    start: jstMidnight(d),
    end: jstMidnight(d + 1),
  }));

  const matched = gassma.events.findMany({
    where: {
      OR: targets.map(({ start, end }) => ({
        started_at: { gte: start, lt: end },
      })),
    },
    orderBy: { started_at: "asc" },
  });
  if (matched.length === 0) return;

  const dateToDays = new Map(
    targets.map(({ start, days }) => [
      Utilities.formatDate(start, TIMEZONE, "yyyy-MM-dd"),
      days,
    ]),
  );
  const annotated = matched.map((e) => ({
    event: e,
    days: dateToDays.get(Utilities.formatDate(e.started_at, TIMEZONE, "yyyy-MM-dd")) ?? 0,
  }));

  const body = annotated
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
