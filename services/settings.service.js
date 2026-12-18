import "server-only";

import { hesabfaRequest } from "@/lib/hesabfa/client";

export async function getCurrency() {
  const response = await hesabfaRequest(
    "setting/GetCurrency",
    {},
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getBusinessInfo() {
  const response = await hesabfaRequest(
    "setting/getBusinessInfo",
    {},
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getProductCategories() {
  const response = await hesabfaRequest(
    "setting/getProductCategories",
    {},
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getWarehouses() {
  const response = await hesabfaRequest(
    "setting/GetWarehouses",
    {},
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getDefaultPriceList() {
  const response = await hesabfaRequest(
    "setting/getDefaultPriceList",
    {},
    {
      retry: true,
    }
  );

  return response.result;
}

export async function getChanges(start = 0) {
  const response = await hesabfaRequest(
    "setting/getChanges",
    {
      start,
    },
    {
      retry: true,
    }
  );

  return response.result;
}