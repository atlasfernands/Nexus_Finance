// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Transactions from "./Transactions";

vi.mock("../features/finance/FinanceContext", () => ({
  useFinance: () => ({
    state: { transactions: [
      { id:"safe-1", description:"Água de dezembro", category:"Moradia", date:"05/12/2026", subcategory:"Casa", type:"saida", status:"pago", amount:95 },
      { id:"safe-2", description:"Internet de dezembro", category:"Serviços", date:"12/12/2026", subcategory:"Casa", type:"saida", status:"pendente", amount:110 },
      { id:"safe-3", description:"Internet de novembro", category:"Serviços", date:"12/11/2026", subcategory:"Casa", type:"saida", status:"pago", amount:110 },
    ] },
    dispatch: vi.fn(),
  }),
}));
vi.mock("../features/transactions/TransactionFormModal", () => ({ default: () => null }));
afterEach(cleanup);

describe("interface de Lançamentos", () => {
  it("filtra pelo nome, categoria e período e restaura todos os lançamentos", () => {
    render(<Transactions />);
    const list = within(screen.getByRole("table"));
    expect(screen.getByRole("status").textContent).toBe("3 de 3 lançamentos");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "agua" } });
    expect(list.getByText("Água de dezembro")).toBeTruthy();
    expect(list.queryByText("Internet de dezembro")).toBeNull();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Internet" } });
    fireEvent.change(screen.getByLabelText("Categoria"), { target: { value: "servicos" } });
    fireEvent.change(screen.getByLabelText("De", {exact:true}), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("Até", {exact:true}), { target: { value: "2026-12-31" } });
    expect(list.getByText("Internet de dezembro")).toBeTruthy();
    expect(list.queryByText("Internet de novembro")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("1 de 3 lançamentos");

    fireEvent.change(screen.getByLabelText("Até", {exact:true}), { target: { value: "2026-11-30" } });
    expect(screen.getByRole("status").textContent).toMatch(/posterior/);
    fireEvent.click(screen.getByRole("button", {name:"Limpar filtros"}));
    expect(list.getByText("Internet de novembro")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("3 de 3 lançamentos");
  });
});
