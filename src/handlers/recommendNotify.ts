import { gassma } from "../repository/gassma";
import { searchEvents, type ConnpassEvent } from "../api/connpass";
import { pushText } from "../api/line";

/**
 * ISO 8601 文字列を JST の `yyyy/MM/dd HH:mm` 形式に整形する。
 * @param iso ISO 8601 形式の日時文字列
 * @returns JST 表記の日時文字列
 */
const formatStartedAt = (iso: string): string => {
  const d = new Date(iso);
  return Utilities.formatDate(d, "Asia/Tokyo", "yyyy/MM/dd HH:mm");
};

/**
 * connpass イベントを LINE 送信用の複数行テキストに整形する。
 * タイトル / 日時 / 場所 / URL の順で改行区切り。
 * @param e connpass イベント
 * @returns 整形済みテキスト
 */
const formatEvent = (e: ConnpassEvent): string => {
  const place = [e.address, e.place].filter((v) => v).join(" ");
  return [e.title, formatStartedAt(e.started_at), place, e.url].filter((v) => v).join("\n");
};

/**
 * おすすめ通知のメイン処理。
 * `word_search` の AND/OR キーワードと `other_search` の固定パラメータ、
 * および今月/来月/再来月 (ym) を組み合わせて 1 回の connpass API 検索に渡し、
 * `events` シートに既登録のイベントを除外した結果を LINE で送信する。
 */
export const run = (): void => {
  const words = gassma.word_search.findMany({});
  if (words.length === 0) return;

  const others = gassma.other_search.findMany({});
  const params = new Map<string, (string | number)[]>();
  others.forEach((o) => {
    const existing = params.get(o.type);
    if (existing) existing.push(o.content);
    else params.set(o.type, [o.content]);
  });

  const andKeywords = words.filter((w) => w.keyword === "AND").map((w) => w.name);
  const orKeywords = words.filter((w) => w.keyword === "OR").map((w) => w.name);
  if (andKeywords.length > 0) params.set("keyword", andKeywords);
  if (orKeywords.length > 0) params.set("keyword_or", orKeywords);

  const today = new Date();
  const yms = [0, 1, 2].map((offset) =>
    Utilities.formatDate(
      new Date(today.getFullYear(), today.getMonth() + offset, 1),
      "Asia/Tokyo",
      "yyyyMM",
    ),
  );
  params.set("ym", yms);

  const events = searchEvents(params);
  if (events.length === 0) return;

  const ids = events.map((e) => e.id);
  const registered = gassma.events.findMany({ where: { id: { in: ids } } });
  const registeredIds = new Set(registered.map((e) => e.id));
  const fresh = events.filter((e) => !registeredIds.has(e.id));
  if (fresh.length === 0) return;

  const body = fresh.map(formatEvent).join("\n\n");
  pushText(`おすすめイベント (${fresh.length}件)\n\n${body}`);
};
