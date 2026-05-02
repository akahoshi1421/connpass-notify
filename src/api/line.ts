import { env } from "../config/env";

const PUSH_URL = "https://api.line.me/v2/bot/message/push";
const REPLY_URL = "https://api.line.me/v2/bot/message/reply";

/**
 * LINE Messaging API の指定エンドポイントに JSON ペイロードを POST する。
 * Authorization ヘッダにチャネルアクセストークンを Bearer として付与する。
 * @param url LINE APIのエンドポイントURL
 * @param payload リクエストボディ
 * @throws レスポンスが2xx以外の場合
 */
const post = (url: string, payload: object) => {
  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: `Bearer ${env.lineApiKey()}` },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
  const code = response.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error(`LINE API error: status=${code}, body=${response.getContentText()}`);
  }
};

/**
 * 設定された USER_ID 宛にテキストメッセージをプッシュ送信する。
 * @param text 送信する本文
 */
export const pushText = (text: string): void => {
  post(PUSH_URL, {
    to: env.userId(),
    messages: [{ type: "text", text }],
  });
};

/**
 * Webhook で受信したメッセージに対し、replyToken を使ってテキストで返信する。
 * @param replyToken Webhook イベントの replyToken
 * @param text 返信本文
 */
export const replyText = (replyToken: string, text: string): void => {
  post(REPLY_URL, {
    replyToken,
    messages: [{ type: "text", text }],
  });
};
