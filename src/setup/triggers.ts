type TriggerSpec = {
  functionName: string;
  intervalDays: number;
  atHour: number;
};

const SPECS: TriggerSpec[] = [
  { functionName: "sendRecommend", intervalDays: 3, atHour: 11 },
  { functionName: "sendReminder", intervalDays: 1, atHour: 11 },
];

/**
 * `sendRecommend` (3日に1回) と `sendReminder` (毎日) の時間ベーストリガーを
 * このプロジェクトに登録する。同じ関数名の既存トリガーは事前に削除するので、
 * 何度実行しても重複は起きない。GAS エディタから手動で 1 度だけ実行する。
 */
export const setupTriggers = (): void => {
  const targetNames = new Set(SPECS.map((s) => s.functionName));
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (targetNames.has(t.getHandlerFunction())) {
      ScriptApp.deleteTrigger(t);
    }
  });

  SPECS.forEach((s) => {
    ScriptApp.newTrigger(s.functionName)
      .timeBased()
      .everyDays(s.intervalDays)
      .atHour(s.atHour)
      .create();
  });
};
