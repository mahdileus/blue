import "server-only";
import { hesabfaRequest } from "@/lib/hesabfa/client";

export async function saveInvoice(invoice) {
  if (!invoice || typeof invoice !== "object") throw new Error("Hesabfa invoice payload is required");
  const response = await hesabfaRequest("invoice/save", { invoice }, { retry: true });
  return response.result;
}

export async function getInvoice({ number, type = 0 }) {
  if (!number) throw new Error("Hesabfa invoice number is required");
  const response = await hesabfaRequest("invoice/get", { number: String(number), type }, { retry: true });
  return response.result;
}

export async function saveInvoicePayment(payload) {
  const response = await hesabfaRequest("invoice/savepayment", payload, { retry: true });
  return response.result;
}

export async function findInvoiceByReference(reference, type = 0) {
  if (!reference) return null;
  const queryInfo = {
    SortBy: "Date",
    SortDesc: true,
    Take: 10,
    Skip: 0,
    Search: String(reference),
    SearchFields: ["Reference"],
  };
  const response = await hesabfaRequest("invoice/getinvoices", { queryInfo, type }, { retry: true });
  const list = Array.isArray(response.result?.List) ? response.result.List : [];
  return list.find((invoice) => String(invoice?.Reference || "").trim() === String(reference).trim()) || null;
}
