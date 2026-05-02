import { gassma } from "../repository/gassma";
import { searchEvents, type ConnpassEvent, type SearchParams } from "../api/connpass";
import { pushText } from "../api/line";

const RATE_LIMIT_INTERVAL_MS = 1100;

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
 * `word_search` シートのキーワードと `other_search` シートの固定パラメータを
 * 組み合わせて connpass API を検索し、`events` シートに既登録のIDを除外した
 * 結果を LINE で送信する。検索間にはレート制限のため約1秒のスリープを挟む。
 */
export const run = (): void => {
  const words = gassma.word_search.findMany({});
  const others = gassma.other_search.findMany({});

  const otherParams: SearchParams = {};
  others.forEach((o) => {
    if (!otherParams[o.type]) otherParams[o.type] = [];
    otherParams[o.type].push(o.content);
  });

  const collected = new Map<number, ConnpassEvent>();
  words.forEach((w) => {
    const params: SearchParams = { ...otherParams, count: [100] };
    if (w.keyword === "AND") params.keyword = [w.name];
    else params.keyword_or = [w.name];

    const events = searchEvents(params);
    if (events.length > 0) {
      const ids = events.map((e) => e.id);
      const registered = gassma.events.findMany({ where: { id: { in: ids } } });
      const registeredIds = new Set(registered.map((e) => e.id));
      events.forEach((e) => {
        if (!registeredIds.has(e.id)) collected.set(e.id, e);
      });
    }
    Utilities.sleep(RATE_LIMIT_INTERVAL_MS);
  });

  if (collected.size === 0) return;

  const body = [...collected.values()].map(formatEvent).join("\n\n");
  pushText(`おすすめイベント (${collected.size}件)\n\n${body}`);
};
