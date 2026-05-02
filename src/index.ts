import { run as runRecommend } from "./handlers/recommendNotify";
import { run as runReminder } from "./handlers/reminderNotify";
import { handle as handleWebhook } from "./handlers/webhook";

declare const global: {
  doPost: (e: GoogleAppsScript.Events.DoPost) => GoogleAppsScript.Content.TextOutput;
  sendRecommend: () => void;
  sendReminder: () => void;
};

global.doPost = (e: GoogleAppsScript.Events.DoPost) => handleWebhook(e);
global.sendRecommend = () => runRecommend();
global.sendReminder = () => runReminder();
