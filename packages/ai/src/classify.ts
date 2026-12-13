import type { CategorySummary, Locale } from "@tranki/core";

export type AiProviderName = "google" | "openai" | "anthropic";

export interface AiModelConfig {
  provider: AiProviderName;
  model: string;
}

export interface MerchantRule {
  pattern: string;
  categoryKey: string;
}

export interface ClassificationMatch {
  normalizedMerchant: string;
  categoryKey: string;
  source: "household_rule" | "chilean_catalog" | "ai_fallback";
}

export interface TransactionClassifier {
  classifyUnknownMerchants(
    merchants: string[],
    availableCategoryKeys: string[],
  ): Promise<Record<string, string>>;
}

export interface InsightNarrator {
  summarizeMonthlySpending(input: {
    locale: Locale;
    totalIncome: number;
    totalSpending: number;
    categories: CategorySummary[];
  }): Promise<string>;
}

/**
 * Shared baseline Chilean merchant rules (zero token cost).
 */
export const CHILEAN_MERCHANT_CATALOG: readonly MerchantRule[] = [
  { pattern: "JUMBO", categoryKey: "groceries" },
  { pattern: "LIDER", categoryKey: "groceries" },
  { pattern: "UNIMARC", categoryKey: "groceries" },
  { pattern: "SANTA ISABEL", categoryKey: "groceries" },
  { pattern: "TOTTUS", categoryKey: "groceries" },
  { pattern: "COPEC", categoryKey: "transport" },
  { pattern: "SHELL", categoryKey: "transport" },
  { pattern: "PETROBRAS", categoryKey: "transport" },
  { pattern: "METRO DE SANTIAGO", categoryKey: "transport" },
  { pattern: "UBER", categoryKey: "transport" },
  { pattern: "ENEL", categoryKey: "utilities" },
  { pattern: "AGUAS ANDINAS", categoryKey: "utilities" },
  { pattern: "METROGAS", categoryKey: "utilities" },
  { pattern: "PEDIDOSYA", categoryKey: "delivery" },
  { pattern: "RAPPI", categoryKey: "delivery" },
  { pattern: "UBER EATS", categoryKey: "delivery" },
];

export function readAiConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): AiModelConfig {
  const rawProvider = env.AI_PROVIDER ?? "google";
  if (
    rawProvider !== "google" &&
    rawProvider !== "openai" &&
    rawProvider !== "anthropic"
  ) {
    throw new Error(`Unsupported AI_PROVIDER: "${rawProvider}"`);
  }
  const model = env.AI_MODEL ?? "gemini-2.5-flash";
  return { provider: rawProvider, model };
}

/**
 * Resolves merchants via Household rules -> shared Chilean catalog -> deduplicated AI fallback.
 */
export async function classifyMerchants(input: {
  merchants: string[];
  householdRules: readonly MerchantRule[];
  availableCategoryKeys: string[];
  classifier?: TransactionClassifier;
}): Promise<ClassificationMatch[]> {
  const uniqueMerchants = [...new Set(input.merchants)];
  const resolved = new Map<string, ClassificationMatch>();
  const unresolved: string[] = [];

  for (const merchant of uniqueMerchants) {
    const upper = merchant.toUpperCase();

    const householdMatch = input.householdRules.find((r) =>
      upper.includes(r.pattern.toUpperCase()),
    );
    if (householdMatch) {
      resolved.set(merchant, {
        normalizedMerchant: merchant,
        categoryKey: householdMatch.categoryKey,
        source: "household_rule",
      });
      continue;
    }

    const catalogMatch = CHILEAN_MERCHANT_CATALOG.find((r) =>
      upper.includes(r.pattern),
    );
    if (catalogMatch) {
      resolved.set(merchant, {
        normalizedMerchant: merchant,
        categoryKey: catalogMatch.categoryKey,
        source: "chilean_catalog",
      });
      continue;
    }

    unresolved.push(merchant);
  }

  if (unresolved.length > 0 && input.classifier) {
    const aiMap = await input.classifier.classifyUnknownMerchants(
      unresolved,
      input.availableCategoryKeys,
    );
    for (const merchant of unresolved) {
      const categoryKey = aiMap[merchant];
      if (categoryKey) {
        resolved.set(merchant, {
          normalizedMerchant: merchant,
          categoryKey,
          source: "ai_fallback",
        });
      }
    }
  }

  return input.merchants
    .map((m) => resolved.get(m))
    .filter((match): match is ClassificationMatch => match !== undefined);
}
