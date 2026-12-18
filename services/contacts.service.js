import "server-only";
import { hesabfaRequest } from "@/lib/hesabfa/client";

export async function getContact(code) {
  if (!code) throw new Error("Hesabfa contact code is required");
  const response = await hesabfaRequest("contact/get", { code: String(code) }, { retry: true });
  return response.result;
}

export async function getContacts({
  take = 20,
  skip = 0,
  sortBy = "Code",
  sortDesc = true,
  search,
  searchFields,
  filters,
} = {}) {
  const queryInfo = {
    Take: Math.max(1, Math.min(Number(take) || 20, 100)),
    Skip: Math.max(0, Number(skip) || 0),
    SortBy: String(sortBy || "Code"),
    SortDesc: Boolean(sortDesc),
  };

  if (search) queryInfo.Search = String(search);
  if (Array.isArray(searchFields) && searchFields.length) queryInfo.SearchFields = searchFields;
  if (Array.isArray(filters) && filters.length) queryInfo.Filters = filters;

  const response = await hesabfaRequest("contact/getcontacts", { queryInfo }, { retry: true });
  return response.result;
}

export async function findContactByTag(tag) {
  const normalizedTag = String(tag || "").trim();
  if (!normalizedTag) return null;

  const result = await getContacts({
    take: 20,
    search: normalizedTag,
    searchFields: ["Tag"],
  });

  const list = Array.isArray(result?.List) ? result.List : Array.isArray(result) ? result : [];
  return list.find((contact) => String(contact?.Tag || "").trim() === normalizedTag) || null;
}

export async function saveContact(contact) {
  if (!contact || typeof contact !== "object") throw new Error("Hesabfa contact payload is required");
  const response = await hesabfaRequest("contact/save", { contact }, { retry: true });
  return response.result;
}
