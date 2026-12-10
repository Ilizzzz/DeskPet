/**
 * WorkBuddy 云服务公开配置。
 *
 * 只包含可公开的 endpoint 与 publishableKey：它们会随应用分发，不构成密钥，
 * 服务端靠 Origin 归属校验与数据库函数内的身份校验来保护数据。
 */
export const CLOUD_CONFIG = {
  endpoint: 'https://deskpet-online.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_J9M48ndCBc29JEkfoNiMQD_NCkcsfABf4ADCklVmSQQhM56on4ij42a',
} as const;
