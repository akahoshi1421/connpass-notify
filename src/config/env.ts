/**
 * PropertiesService から指定キーの値を取得する。
 * @param key スクリプトプロパティのキー名
 * @returns プロパティ値
 * @throws プロパティが未設定の場合
 */
const get = (key: string): string => {
  const value = PropertiesService.getScriptProperties().getProperty(key);
  if (!value)
    throw new Error(`PropertiesService に "${key}" が設定されていません`);
  return value;
};

/**
 * スクリプトプロパティに保存された各種APIキー/IDへのアクセサ。
 */
export const env = {
  /** connpass APIキー (`CONNPASS_API_KEY`) を返す。 */
  connpassApiKey: () => get("CONNPASS_API_KEY"),
  /** LINE Messaging APIのチャネルアクセストークン (`LINE_API_KEY`) を返す。 */
  lineApiKey: () => get("LINE_API_KEY"),
  /** 通知送信先のLINE userId (`USER_ID`) を返す。 */
  userId: () => get("USER_ID"),
  /** メールアドレス */
  email: () => get("HOST_EMAIL"),
};
