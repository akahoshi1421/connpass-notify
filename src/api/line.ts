import { env } from "../config/env";

const PUSH_URL = "https://api.line.me/v2/bot/message/push";
const REPLY_URL = "https://api.line.me/v2/bot/message/reply";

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

export const pushText = (text: string): void => {
  post(PUSH_URL, {
    to: env.userId(),
    messages: [{ type: "text", text }],
  });
};

export const replyText = (replyToken: string, text: string): void => {
  post(REPLY_URL, {
    replyToken,
    messages: [{ type: "text", text }],
  });
};
