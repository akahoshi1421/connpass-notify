import { run as runRecommend } from "./handlers/recommendNotify";
import { run as runReminder } from "./handlers/reminderNotify";
import { handle as handleWebhook } from "./handlers/webhook";

export function doPost(e: GoogleAppsScript.Events.DoPost) {
  return handleWebhook(e);
}

export function sendRecommend(): void {
  runRecommend();
}

export function sendReminder(): void {
  runReminder();
}
