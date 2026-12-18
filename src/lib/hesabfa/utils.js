import { randomUUID } from "crypto";

export function createRequestUniqueId() {
  return randomUUID();
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function removeUndefined(object) {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined)
  );
}

export function normalizeEndpoint(endpoint) {
  return String(endpoint || "")
    .trim()
    .replace(/^\/+/, "");
}

export function isRetryableHttpStatus(status) {
  return (
    status === 408 ||
    status === 425 ||
    status === 429 ||
    status >= 500
  );
}