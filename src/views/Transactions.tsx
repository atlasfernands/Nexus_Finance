/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { useFinance } from "../features/finance/FinanceContext";
import TransactionFormModal from "../features/transactions/TransactionFormModal";
import {
  formatSignedCurrency,
  formatTransactionStatusLabel,
  formatTransactionTypeLabel,
} from "../features/transactions/transactionForm";
import {
  Transaction,
  TransactionStatus,
  TransactionSubcategory,
  TransactionType,
} from "../types";
import { cn } from "../lib/utils";
import {
  filterTransactions,
  INITIAL_TRANSACTION_FILTERS,
  transactionCategoryOptions,
  type TransactionFilters,
} from "../features/transactions/transactionSearch";

const filterControl = "block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-brand-border bg-slate-900 px-3 py-2 text-base text-slate-200 [color-scheme:dark] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-green";
const filterLabel = "grid min-w-0 gap-1 text-sm text-slate-300";

export default function Transactions() {
  const { state, dispatch } = useFinance();
  const [filters, setFilters] = useState(INITIAL_TRANSACTION_FILTERS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const categories = useMemo(() => transactionCategoryOptions(state.transactions), [state.transactions]);
  const filteredTransactions = useMemo(
    () => filterTransactions(state.transactions, filters),
    [filters, state.transactions]
  );
  const invalidRange = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const hasFilters = Object.keys(INITIAL_TRANSACTION_FILTERS).some((key) => {
    const field = key as keyof TransactionFilters;
    return filters[field] !== INITIAL_TRANSACTION_FILTERS[field];
  });

  function setFilter<K extends keyof TransactionFilters>(key: K, value: TransactionFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const openEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  const deleteTransaction = (id: string) => {
    if (confirm("Deseja realmente excluir este lancamento?")) {
      dispatch({ type: "DELETE_TRANSACTION", payload: id });
    }
  };

  const handleTransactionRowKeyDown = (
    event: React.KeyboardEvent<HTMLTableRowElement>,
    transaction: Transaction
  ) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    openEdit(transaction);
  };

  return (
    <div className="space-y-6">
      <section aria-label="Buscar lançamentos" className="space-y-4 rounded-xl border border-brand-border bg-brand-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className={cn(filterLabel, "flex-1")}>
            Buscar por nome ou descrição
            <span className="relative block min-w-0">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                type="search"
                placeholder="Ex.: Internet"
                className={cn(filterControl, "pl-10")}
                value={filters.query}
                onChange={(event) => setFilter("query", event.target.value)}
              />
            </span>
          </label>
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap sm:w-auto"
          >
            <Plus size={18} /> Novo lançamento
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <label className={cn(filterLabel, "col-span-2 lg:col-span-1")}>
            Categoria
            <select className={filterControl} value={filters.category} onChange={(event) => setFilter("category", event.target.value)}>
              <option value="">Todas as categorias</option>
              {categories.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className={filterLabel}>
            De
            <input
              type="date"
              className={cn(filterControl, "appearance-none")}
              value={filters.fromDate}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? "transaction-date-error" : undefined}
              onChange={(event) => setFilter("fromDate", event.target.value)}
            />
          </label>
          <label className={filterLabel}>
            Até
            <input
              type="date"
              className={cn(filterControl, "appearance-none")}
              value={filters.toDate}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? "transaction-date-error" : undefined}
              onChange={(event) => setFilter("toDate", event.target.value)}
            />
          </label>
          <label className={filterLabel}>
            Tipo
            <select className={filterControl} value={filters.type} onChange={(event) => setFilter("type", event.target.value as TransactionFilters["type"])}>
              <option value="todos">Todos os tipos</option>
              <option value={TransactionType.INCOME}>Entradas</option>
              <option value={TransactionType.EXPENSE}>Saídas</option>
            </select>
          </label>
          <label className={filterLabel}>
            Área
            <select className={filterControl} value={filters.subcategory} onChange={(event) => setFilter("subcategory", event.target.value as TransactionFilters["subcategory"])}>
              <option value="todos">Casa e Loja</option>
              <option value={TransactionSubcategory.HOME}>Casa</option>
              <option value={TransactionSubcategory.STORE}>Loja</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className={cn("text-sm", invalidRange ? "text-brand-yellow" : "text-slate-400")}>
            {invalidRange
              ? <span id="transaction-date-error">A data final deve ser igual ou posterior à inicial.</span>
              : `${filteredTransactions.length} de ${state.transactions.length} lançamentos`}
          </p>
          {hasFilters && (
            <button type="button" onClick={() => setFilters(INITIAL_TRANSACTION_FILTERS)} className="min-h-11 rounded-lg border border-brand-border px-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-brand-green">
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      <div className="trading-card overflow-hidden">
        <div className="overflow-x-auto pb-4">
          <table className="min-w-[980px] w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-brand-border text-slate-500 font-bold uppercase tracking-wider">
                <th className="px-4 py-2">Data</th>
                <th className="px-4 py-2">Descricao</th>
                <th className="px-4 py-2">Categoria</th>
                <th className="px-4 py-2">Tipo</th>
                <th className="px-4 py-2 text-right">Valor (R$)</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right">Saldo Acumulado (R$)</th>
                <th className="px-4 py-2 text-center">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/50">
              {filteredTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  role="button"
                  tabIndex={0}
                  title={`Editar lancamento ${transaction.description}`}
                  onClick={() => openEdit(transaction)}
                  onKeyDown={(event) => handleTransactionRowKeyDown(event, transaction)}
                  className="group cursor-pointer transition-colors hover:bg-slate-800/30 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-green/60"
                >
                  <td className="px-4 py-3 font-mono text-slate-400">{transaction.date}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-white">{transaction.description}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{transaction.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                        transaction.type === TransactionType.INCOME
                          ? "bg-brand-green/10 text-brand-green"
                          : "bg-brand-red/10 text-brand-red"
                      )}
                    >
                      {formatTransactionTypeLabel(transaction.type)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    <span className={transaction.type === TransactionType.INCOME ? "text-brand-green" : "text-white"}>
                      {formatSignedCurrency(transaction.amount, transaction.type === TransactionType.EXPENSE)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div
                      className={cn(
                        "inline-flex rounded px-2 py-0.5 text-[10px] font-bold",
                        transaction.status === TransactionStatus.PAID
                          ? "bg-brand-green/10 text-brand-green"
                          : transaction.status === TransactionStatus.PENDING
                            ? "bg-brand-yellow/10 text-brand-yellow"
                            : "bg-brand-red/10 text-brand-red"
                      )}
                    >
                      {formatTransactionStatusLabel(transaction.status, transaction.type)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-300">
                    {typeof transaction.runningBalance === "number"
                      ? formatSignedCurrency(transaction.runningBalance, transaction.runningBalance < 0)
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteTransaction(transaction.id);
                        }}
                        aria-label={`Excluir lancamento ${transaction.description}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-brand-border bg-slate-900/70 text-slate-300 transition-colors hover:border-brand-red/30 hover:bg-brand-red/10 hover:text-brand-red"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
        {filteredTransactions.length === 0 && !invalidRange && (
          <p className="px-4 py-10 text-center text-sm text-slate-400">
            {hasFilters ? "Nenhum lançamento encontrado com esses filtros." : "Nenhum lançamento cadastrado."}
          </p>
        )}
      </div>
      <TransactionFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTransaction(null);
        }}
        transactionToEdit={editingTransaction}
      />
    </div>
  );
}
