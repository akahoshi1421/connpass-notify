import { run as runRecommend } from "./handlers/recommendNotify";
import { run as runReminder } from "./handlers/reminderNotify";
import { handle as handleWebhook } from "./handlers/webhook";
import { setupTriggers } from "./setup/triggers";

declare const global: {
  doPost: (e: GoogleAppsScript.Events.DoPost) => GoogleAppsScript.Content.TextOutput;
  sendRecommend: () => void;
  sendReminder: () => void;
  setupTriggers: () => void;
};

/**
 * GAS Web App の POST エントリポイント。LINE Webhook 受信を処理する。
 * @param e GAS の doPost イベント
 */
global.doPost = (e: GoogleAppsScript.Events.DoPost) => handleWebhook(e);

/**
 * 時間ベーストリガー (3日に1回) から呼び出されるエントリ。
 * connpass を検索しおすすめイベントを LINE 通知する。
 */
global.sendRecommend = () => runRecommend();

/**
 * 時間ベーストリガー (毎日11時頃) から呼び出されるエントリ。
 * 登録済みイベントの開催日が当日/1日前/3日前/7日前のものを LINE 通知する。
 */
global.sendReminder = () => runReminder();

/**
 * 初回セットアップ用エントリ。GAS エディタから手動で 1 度実行すると
 * sendRecommend / sendReminder の時間ベーストリガーが自動登録される。
 */
global.setupTriggers = () => setupTriggers();
