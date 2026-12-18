const PRICE_DIVISOR =
  Number(process.env.HESABFA_PRICE_DIVISOR || 1);

export function hesabfaToSitePrice(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }

  return Math.round(amount / PRICE_DIVISOR);
}

export function siteToHesabfaPrice(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }

  return Math.round(amount * PRICE_DIVISOR);
}