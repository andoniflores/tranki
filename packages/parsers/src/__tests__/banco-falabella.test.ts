import { describe, expect, it } from "vitest";
import { BancoFalabellaCuentaCorrienteSource } from "../banco-falabella-cc";
import { extractInstallmentInfo } from "../normalize";
import {
  StatementReconciliationError,
  parseAndReconcile,
} from "../statement-source";

describe("BancoFalabellaCuentaCorrienteSource", () => {
  const source = new BancoFalabellaCuentaCorrienteSource();

  it("parses and reconciles a valid Banco Falabella statement", () => {
    const sample = [
      "BANCO FALABELLA - CARTOLA CUENTA CORRIENTE",
      "PERIODO: 01/11/2026 - 30/11/2026",
      "SALDO ANTERIOR: $ 500.000",
      "01/11/2026 | ABONO SUELDO | +1.200.000",
      "05/11/2026 | JUMBO BILBAO | -85.400",
      "12/11/2026 | COPEC VITACURA | -45.000",
      "SALDO FINAL: $ 1.569.600",
    ].join("\n");

    const input = { filename: "cartola-nov-2026.txt", textContent: sample };
    expect(source.canParse(input)).toBe(true);

    const { statement, reconciliation } = parseAndReconcile(source, input);
    expect(reconciliation.reconciled).toBe(true);
    expect(statement.transactions).toHaveLength(3);
    expect(statement.transactions[1]?.amount).toBe(85400);
  });

  it("throws StatementReconciliationError when totals do not match", () => {
    const broken = [
      "BANCO FALABELLA - CARTOLA CUENTA CORRIENTE",
      "PERIODO: 01/11/2026 - 30/11/2026",
      "SALDO ANTERIOR: 100.000",
      "05/11/2026 | COMPRA | -20.000",
      "SALDO FINAL: 90.000",
    ].join("\n");

    expect(() =>
      parseAndReconcile(source, { filename: "broken.txt", textContent: broken }),
    ).toThrow(StatementReconciliationError);
  });
});

describe("extractInstallmentInfo", () => {
  it("parses slash and Spanish cuota formats", () => {
    expect(extractInstallmentInfo("FALABELLA TIENDA 03/12")).toEqual({
      currentInstallment: 3,
      totalInstallments: 12,
    });
    expect(extractInstallmentInfo("PC FACTORY CUOTA 2 DE 6")).toEqual({
      currentInstallment: 2,
      totalInstallments: 6,
    });
  });
});
