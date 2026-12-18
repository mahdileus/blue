import "server-only";

function requiredEnv(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Environment variable "${name}" is required`);
  }

  return value;
}

function optionalNumber(value) {
  if (!value) return undefined;

  const number = Number(value);

  return Number.isFinite(number) ? number : undefined;
}

export const hesabfaConfig = Object.freeze({
  baseUrl:
    process.env.HESABFA_BASE_URL?.trim() ||
    "https://api.hesabfa.com/v1",

  apiKey: requiredEnv("HESABFA_API_KEY"),

  loginToken: requiredEnv("HESABFA_LOGIN_TOKEN"),

  yearId: optionalNumber(process.env.HESABFA_YEAR_ID),

  hookPassword:
    process.env.HESABFA_HOOK_PASSWORD?.trim() || "",

  partnerPriceList:
    process.env.HESABFA_PARTNER_PRICE_LIST?.trim() || "همکار",

  timeout: 20_000,

  retry: {
    attempts: 3,
    baseDelay: 500,
  },
});