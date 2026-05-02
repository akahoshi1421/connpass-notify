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

export type SearchParams = Record<string, (string | number)[]>;

const buildQuery = (params: SearchParams): string => {
  const parts: string[] = [];
  Object.entries(params).forEach(([key, values]) => {
    values.forEach((v) => parts.push(`${key}=${encodeURIComponent(String(v))}`));
  });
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
