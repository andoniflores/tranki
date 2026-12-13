import {
  reconcileStatement,
  type ParsedStatement,
  type ReconciliationResult,
  type StatementSourceId,
} from "@tranki/core";

export interface StatementInput {
  filename: string;
  textContent: string;
}

export interface VerifiedStatementParse {
  statement: ParsedStatement;
  reconciliation: ReconciliationResult;
}

export class StatementReconciliationError extends Error {
  readonly reconciliation: ReconciliationResult;

  constructor(sourceId: StatementSourceId, reconciliation: ReconciliationResult) {
    super(
      `Statement "${sourceId}" failed reconciliation: expected ${reconciliation.expectedClosingBalance}, got ${reconciliation.closingBalance} (delta ${reconciliation.delta})`,
    );
    this.name = "StatementReconciliationError";
    this.reconciliation = reconciliation;
  }
}

export interface StatementSource {
  readonly id: StatementSourceId;
  canParse(input: StatementInput): boolean;
  parse(input: StatementInput): ParsedStatement;
}

export function parseAndReconcile(
  source: StatementSource,
  input: StatementInput,
): VerifiedStatementParse {
  const statement = source.parse(input);
  const reconciliation = reconcileStatement(statement);
  if (!reconciliation.reconciled) {
    throw new StatementReconciliationError(source.id, reconciliation);
  }
  return { statement, reconciliation };
}
