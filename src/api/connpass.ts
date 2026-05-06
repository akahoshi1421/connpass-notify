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

/**
 * connpass APIへ渡す検索パラメータ。
 * 同じキーが複数値を持つ場合は `key=v1&key=v2` の形でクエリ化される。
 * Map を使うことで、ユーザ由来のキー (シートの type 列など) を
 * 直接オブジェクトプロパティに代入してプロトタイプ汚染するリスクを避ける。
 */
export type SearchParams = Map<string, (string | number)[]>;

/**
 * SearchParams を URL クエリ文字列 (`a=1&b=2&b=3`) に変換する。
 * @param params キーと値配列の Map
 * @returns `&` 区切りのクエリ文字列 (空なら空文字)
 */
const buildQuery = (params: SearchParams): string => {
  const parts: string[] = [];
  params.forEach((values, key) => {
    values.forEach((v) =>
      parts.push(`${key}=${encodeURIComponent(String(v))}`),
    );
  });
  return parts.join("&");
};

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

/**
 * connpass API v2 (`/api/v2/events/`) でイベントを検索する。
 * 認証は `X-API-Key` ヘッダで行う。
 * CloudFront WAF が GAS egress IP のうち一部を断続的に弾くため、
 * 403 が返った場合は最大 MAX_RETRIES 回までスリープを挟んで再試行する。
 * @param params 検索パラメータ (keyword / keyword_or / prefecture / order / event_id / count など)
 * @returns 取得したイベント配列
 * @throws リトライしても 2xx 以外の場合
 */
export const searchEvents = (params: SearchParams): ConnpassEvent[] => {
  const query = buildQuery(params);
  const url = query ? `${BASE_URL}?${query}` : BASE_URL;

  const fetchOnce = (): GoogleAppsScript.URL_Fetch.HTTPResponse =>
    UrlFetchApp.fetch(url, {
      method: "get",
      headers: {
        "X-API-Key": env.connpassApiKey(),
        "User-Agent": `connpass-notify/1.0 (${env.email()})`,
      },
      muteHttpExceptions: true,
    });

  const tryFetch = (
    attemptsLeft: number,
  ): GoogleAppsScript.URL_Fetch.HTTPResponse => {
    const response = fetchOnce();
    const code = response.getResponseCode();
    if (code >= 200 && code < 300) return response;
    if (code === 403 && attemptsLeft > 1) {
      Utilities.sleep(RETRY_DELAY_MS);
      return tryFetch(attemptsLeft - 1);
    }
    throw new Error(
      `connpass API error: status=${code}, body=${response.getContentText()}`,
    );
  };

  const response = tryFetch(MAX_RETRIES);
  const json = JSON.parse(response.getContentText()) as ConnpassEventsResponse;
  return json.events;
};
