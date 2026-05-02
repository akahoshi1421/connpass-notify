const get = (key: string): string => {
  const value = PropertiesService.getScriptProperties().getProperty(key);
  if (!value) throw new Error(`PropertiesService に "${key}" が設定されていません`);
  return value;
};

export const env = {
  connpassApiKey: () => get("CONNPASS_API_KEY"),
  lineApiKey: () => get("LINE_API_KEY"),
  userId: () => get("USER_ID"),
};
