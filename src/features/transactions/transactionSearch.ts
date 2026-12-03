import type { Transaction, TransactionSubcategory, TransactionType } from "../../types";
import { parseDateString } from "../../lib/utils";

export interface TransactionFilters {
  query: string;
  category: string;
  fromDate: string;
  toDate: string;
  type: TransactionType | "todos";
  subcategory: TransactionSubcategory | "todos";
}

export const INITIAL_TRANSACTION_FILTERS: TransactionFilters = {
  query: "",
  category: "",
  fromDate: "",
  toDate: "",
  type: "todos",
  subcategory: "todos",
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
}

export function transactionCategoryOptions(transactions: readonly Transaction[]) {
  const categories = new Map<string, string>();
  for (const { category } of transactions) {
    const key = normalize(category);
    if (key && !categories.has(key)) categories.set(key, category.trim());
  }
  return Array.from(categories, ([value, label]) => ({ value, label })).sort(
    (a, b) => a.label.localeCompare(b.label, "pt-BR")
  );
}

function dateKey(value: string) {
  const raw = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  const parts = iso ? [iso[3], iso[2], iso[1]] : br?.slice(1);
  if (!parts) return null;
  const [day, month, year] = parts.map(Number);
  const date = parseDateString(`${day}/${month}/${year}`);
  if (!date || date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) return null;
  return year * 10000 + month * 100 + day;
}

export function filterTransactions(transactions: readonly Transaction[], filters: TransactionFilters) {
  const terms = normalize(filters.query).split(" ").filter(Boolean);
  const from = filters.fromDate ? dateKey(filters.fromDate) : null;
  const to = filters.toDate ? dateKey(filters.toDate) : null;
  if (from !== null && to !== null && from > to) return [];

  return transactions.filter((transaction) => {
    if (filters.type !== "todos" && transaction.type !== filters.type) return false;
    if (filters.subcategory !== "todos" && transaction.subcategory !== filters.subcategory) return false;

    const category = normalize(transaction.category);
    if (filters.category && category !== filters.category) return false;
    if (terms.length) {
      const haystack = normalize(transaction.description) + " " + category;
      if (!terms.every((term) => haystack.includes(term))) return false;
    }
    if (from !== null || to !== null) {
      const date = dateKey(transaction.date);
      if (date === null || (from !== null && date < from) || (to !== null && date > to)) return false;
    }
    return true;
  });
}
