import { describe, expect, it } from "vitest";
import { TransactionStatus, TransactionSubcategory, TransactionType, type Transaction } from "../../types";
import { filterTransactions, INITIAL_TRANSACTION_FILTERS, transactionCategoryOptions, type TransactionFilters } from "./transactionSearch";

const expense: Omit<Transaction, "id" | "description" | "category" | "date"> = {
  amount: 100, type: TransactionType.EXPENSE, subcategory: TransactionSubcategory.HOME,
  status: TransactionStatus.PENDING, recurring: false,
};
const transactions: Transaction[] = [
  { ...expense, id: "agua", description: "Água de dezembro", category: "Moradia", date: "05/12/2026" },
  { ...expense, id: "luz", description: "Conta de Luz", category: "MORADIA", date: "2026-12-12" },
  { ...expense, id: "net", description: "Internet", category: "Serviços", date: "15/12/2026" },
  { ...expense, id: "loja", description: "Conta de Luz", category: "Serviços", date: "31/12/2026", subcategory: TransactionSubcategory.STORE },
  { ...expense, id: "inv", description: "Sem data válida", category: "Outros", date: "31/02/2026" },
];
const ids = (filters: Partial<TransactionFilters>) =>
  filterTransactions(transactions, { ...INITIAL_TRANSACTION_FILTERS, ...filters }).map(({ id }) => id);

describe("busca de lançamentos", () => {
  it("busca por descrição e categoria sem distinguir maiúsculas ou acentos", () => {
    expect(ids({ query: "  AGUA   moradia " })).toEqual(["agua"]);
    expect(ids({ query: "servicos" })).toEqual(["net", "loja"]);
  });
  it("agrupa categorias equivalentes", () => {
    expect(transactionCategoryOptions(transactions)).toEqual([
      {value:"moradia", label:"Moradia"}, {value:"outros", label:"Outros"}, {value:"servicos", label:"Serviços"},
    ]);
  });
  it("combina busca, categoria, área, tipo e datas com limites inclusivos", () => {
    expect(ids({ query:"conta", category:"moradia", fromDate:"2026-12-12", toDate:"2026-12-12", type:TransactionType.EXPENSE, subcategory:TransactionSubcategory.HOME })).toEqual(["luz"]);
    expect(ids({ query:"conta", category:"servicos", subcategory:TransactionSubcategory.HOME })).toEqual([]);
    expect(ids({ type:TransactionType.INCOME })).toEqual([]);
  });
  it("aceita datas abertas e não inclui datas inválidas em buscas por período", () => {
    expect(ids({ fromDate:"2026-12-15" })).toEqual(["net", "loja"]);
    expect(ids({ toDate:"2026-12-12" })).toEqual(["agua", "luz"]);
    expect(ids({ fromDate:"2026-12-15", toDate:"2026-12-14" })).toEqual([]);
  });
  it("mantém a ordem e todos os resultados quando os filtros são limpos", () => {
    expect(ids({})).toEqual(["agua", "luz", "net", "loja", "inv"]);
  });
});
