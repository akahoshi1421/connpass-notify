import { gassma } from "../repository/gassma";
import { pushText } from "../api/line";

const TARGET_DAYS_BEFORE = [0, 1, 3, 7];
const TIMEZONE = "Asia/Tokyo";
const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * 今日 (JST) から N 日後の `yyyy-MM-dd` 文字列を返す。
 * @param daysFromToday 今日からの日数
 * @returns JST 基準の日付文字列
 */
const jstDateStringDaysAhead = (daysFromToday: number): string => {
  const target = new Date(Date.now() + daysFromToday * DAY_MS);
  return Utilities.formatDate(target, TIMEZONE, "yyyy-MM-dd");
};

/**
 * ISO 8601 文字列を JST の `yyyy/MM/dd HH:mm` 形式に整形する。
 * @param iso ISO 8601 形式の日時文字列
 * @returns JST 表記の日時文字列
 */
const formatStartedAt = (iso: string): string =>
  Utilities.formatDate(new Date(iso), TIMEZONE, "yyyy/MM/dd HH:mm");

/**
 * 日数差を表示用ラベルに変換する。
 * @param days 開催日までの日数差
 * @returns `当日` または `N日前`
 */
const labelOf = (days: number): string => (days === 0 ? "当日" : `${days}日前`);

/**
 * リマインド通知のメイン処理。
 * `events` シートから開催日 (JST) が当日 / 1日前 / 3日前 / 7日前のイベントを
 * `where: { OR: [...] }` で直接絞り込んで取得し、まとめて LINE で送信する。
 */
export const run = (): void => {
  const targetDates = TARGET_DAYS_BEFORE.map((d) => ({
    days: d,
    date: jstDateStringDaysAhead(d),
  }));

  const matched = gassma.events.findMany({
    where: {
      OR: targetDates.map(({ date }) => ({ started_at: { startsWith: date } })),
    },
    orderBy: { started_at: "asc" },
  });
  if (matched.length === 0) return;

  const dateToDays = new Map(targetDates.map(({ date, days }) => [date, days]));
  const annotated = matched.map((e) => ({
    event: e,
    days: dateToDays.get(e.started_at.slice(0, 10)) ?? 0,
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
