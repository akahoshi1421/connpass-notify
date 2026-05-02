import { env } from "../config/env";

const BASE_URL = "https://connpass.com/api/v2/events/";

export type ConnpassEvent = {
  id: number;
  title: string;
  started_at: string;
  ended_at: string;
  address: string | null;
  place: string | null;
  url: string;
};

type ConnpassEventsResponse = {
  results_returned: number;
  results_available: number;
  results_start: number;
  events: ConnpassEvent[];
};

export type SearchParams = {
  event_id?: number[];
  keyword?: string[];
  keyword_or?: string[];
  prefecture?: string[];
  order?: number;
  count?: number;
  start?: number;
};

const buildQuery = (params: SearchParams): string => {
  const parts: string[] = [];
  const append = (key: string, values: (string | number)[] | undefined) => {
    if (!values) return;
    for (const v of values) parts.push(`${key}=${encodeURIComponent(String(v))}`);
  };
  append("event_id", params.event_id);
  append("keyword", params.keyword);
  append("keyword_or", params.keyword_or);
  append("prefecture", params.prefecture);
  if (params.order !== undefined) parts.push(`order=${params.order}`);
  if (params.count !== undefined) parts.push(`count=${params.count}`);
  if (params.start !== undefined) parts.push(`start=${params.start}`);
  return parts.join("&");
};

export const searchEvents = (params: SearchParams): ConnpassEvent[] => {
  const query = buildQuery(params);
  const url = query ? `${BASE_URL}?${query}` : BASE_URL;
  const response = UrlFetchApp.fetch(url, {
    method: "get",
    headers: { "X-API-Key": env.connpassApiKey() },
    muteHttpExceptions: true,
  });
  const code = response.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error(`connpass API error: status=${code}, body=${response.getContentText()}`);
  }
  const json = JSON.parse(response.getContentText()) as ConnpassEventsResponse;
  return json.events;
};
