import { db } from "../repository/gassma";
import { searchEvents, type ConnpassEvent, type SearchParams } from "../api/connpass";
import { pushText } from "../api/line";

const RATE_LIMIT_INTERVAL_MS = 1100;

const formatStartedAt = (iso: string): string => {
  const d = new Date(iso);
  return Utilities.formatDate(d, "Asia/Tokyo", "yyyy/MM/dd HH:mm");
};

const formatEvent = (e: ConnpassEvent): string => {
  const place = [e.address, e.place].filter((v) => v).join(" ");
  return [e.title, formatStartedAt(e.started_at), place, e.url].filter((v) => v).join("\n");
};

export const run = (): void => {
  const words = db().word_search.findMany({});
  const others = db().other_search.findMany({});

  const prefecture = others.filter((o) => o.type === "prefecture").map((o) => o.content);
  const orderRow = others.find((o) => o.type === "order");
  const order = orderRow ? Number(orderRow.content) : undefined;

  const registered = db().events.findMany({});
  const registeredIds = new Set(registered.map((e) => e.id));

  const collected = new Map<number, ConnpassEvent>();
  for (const w of words) {
    const params: SearchParams = { count: 100 };
    if (prefecture.length > 0) params.prefecture = prefecture;
    if (order !== undefined) params.order = order;
    if (w.keyword === "AND") params.keyword = [w.name];
    else params.keyword_or = [w.name];

    const events = searchEvents(params);
    for (const e of events) {
      if (!registeredIds.has(e.id)) collected.set(e.id, e);
    }
    Utilities.sleep(RATE_LIMIT_INTERVAL_MS);
  }

  if (collected.size === 0) return;

  const body = [...collected.values()].map(formatEvent).join("\n\n");
  pushText(`おすすめイベント (${collected.size}件)\n\n${body}`);
};
