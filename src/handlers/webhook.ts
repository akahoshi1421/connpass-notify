import { gassma } from "../repository/gassma";
import { searchEvents } from "../api/connpass";
import { replyText } from "../api/line";

const REGISTER_PATTERN = /^登録\s*[:：]\s*(\d+)\s*$/;
const DELETE_PATTERN = /^削除\s*[:：]\s*(\d+)\s*$/;

/**
 * 「登録: <ID>」メッセージの処理。connpass API からイベント詳細を取得し、
 * `events` シートに upsert したうえで成功/失敗を reply で返す。
 * @param replyToken Webhook イベントの replyToken
 * @param eventId 登録対象の connpass イベントID
 */
const handleRegister = (replyToken: string, eventId: number): void => {
  const events = searchEvents(new Map([["event_id", [eventId]]]));
  if (events.length === 0) {
    replyText(replyToken, `イベントID ${eventId} が見つかりません`);
    return;
  }
  const target = events[0];
  const place = [target.address, target.place].filter((v) => v).join(" ");
  gassma.events.upsert({
    where: { id: target.id },
    create: {
      id: target.id,
      name: target.title,
      place,
      started_at: target.started_at,
      url: target.url,
    },
    update: {
      name: target.title,
      place,
      started_at: target.started_at,
      url: target.url,
    },
  });
  replyText(replyToken, `登録しました: ${target.title}`);
};

/**
 * 「削除: <ID>」メッセージの処理。`events` シートから該当行を削除し、
 * 結果を reply で返す。未登録の場合はその旨を返す。
 * @param replyToken Webhook イベントの replyToken
 * @param eventId 削除対象の connpass イベントID
 */
const handleDelete = (replyToken: string, eventId: number): void => {
  const existing = gassma.events.findFirst({ where: { id: eventId } });
  if (!existing) {
    replyText(replyToken, `イベントID ${eventId} は登録されていません`);
    return;
  }
  gassma.events.delete({ where: { id: eventId } });
  replyText(replyToken, `削除しました: ${existing.name}`);
};

/**
 * 受信テキストを「登録」「削除」コマンドにマッチさせ、
 * いずれかに該当すれば対応するハンドラを呼び出す。
 * マッチしない場合は何もしない。
 * @param replyToken Webhook イベントの replyToken
 * @param text 受信テキスト本文
 */
const processMessage = (replyToken: string, text: string): void => {
  const registerMatch = text.match(REGISTER_PATTERN);
  if (registerMatch) {
    handleRegister(replyToken, Number(registerMatch[1]));
    return;
  }
  const deleteMatch = text.match(DELETE_PATTERN);
  if (deleteMatch) {
    handleDelete(replyToken, Number(deleteMatch[1]));
    return;
  }
};

type LineWebhookBody = {
  events: Array<{
    type: string;
    replyToken?: string;
    message?: { type: string; text?: string };
  }>;
};

/**
 * LINE Webhook (`doPost`) のエントリ。
 * リクエストボディから message イベントを取り出し processMessage に流す。
 * 個別イベントの例外は捕捉して reply で通知する。常に `OK` を返す。
 * @param e GAS の doPost イベント
 * @returns `OK` を返す TextOutput
 */
export const handle = (e: GoogleAppsScript.Events.DoPost): GoogleAppsScript.Content.TextOutput => {
  try {
    const body = JSON.parse(e.postData.contents) as LineWebhookBody;
    body.events.forEach((ev) => {
      if (ev.type !== "message" || !ev.replyToken) return;
      if (ev.message?.type !== "text" || !ev.message.text) return;
      try {
        processMessage(ev.replyToken, ev.message.text);
      } catch (err) {
        console.error(String(err));
        replyText(ev.replyToken, "処理に失敗しました");
      }
    });
  } catch (err) {
    console.error(String(err));
  }
  return ContentService.createTextOutput("OK");
};
