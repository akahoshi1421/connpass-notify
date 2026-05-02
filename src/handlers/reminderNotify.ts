import { gassma } from "../repository/gassma";
import { pushText } from "../api/line";

const TARGET_DAYS_BEFORE = new Set([0, 1, 3, 7]);
const TIMEZONE = "Asia/Tokyo";

/**
 * ISO 8601 文字列を JST の `yyyy-MM-dd` (日付部分のみ) に変換する。
 * @param iso ISO 8601 形式の日時文字列
 * @returns JST 基準の日付文字列
 */
const toJstDate = (iso: string): string =>
  Utilities.formatDate(new Date(iso), TIMEZONE, "yyyy-MM-dd");

/**
 * 今日からイベント開催日までの日数差 (JST 基準) を計算する。
 * 同じ日 = 0、翌日 = 1、過去日 = 負の値。
 * @param startedAtIso イベント開始日時 (ISO 8601)
 * @returns 開催日までの日数差
 */
const daysUntilEvent = (startedAtIso: string): number => {
  const eventDay = toJstDate(startedAtIso);
  const today = toJstDate(new Date().toISOString());
  const eventTime = Date.parse(`${eventDay}T00:00:00+09:00`);
  const todayTime = Date.parse(`${today}T00:00:00+09:00`);
  return Math.round((eventTime - todayTime) / (1000 * 60 * 60 * 24));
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
 * `events` シートに登録されたイベントのうち、開催日 (JST) が
 * 当日 / 1日前 / 3日前 / 7日前のいずれかに該当するもののみを
 * まとめて LINE で送信する。
 */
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
