import type { ResourceDefinition } from "./types.js";
import { settlements } from "./settlements.js";
import { settlementTransactions } from "./settlementTransactions.js";
import { transactions } from "./transactions.js";
import { customers } from "./customers.js";
import { subaccounts } from "./subaccounts.js";
import { plans } from "./plans.js";
import { subscriptions } from "./subscriptions.js";
import { refunds } from "./refunds.js";
import { disputes } from "./disputes.js";
import { transfers } from "./transfers.js";
import { transferRecipients } from "./transferRecipients.js";

export type { ResourceDefinition } from "./types.js";

const definitions: ResourceDefinition[] = [
  settlements,
  settlementTransactions,
  transactions,
  customers,
  subaccounts,
  plans,
  subscriptions,
  refunds,
  disputes,
  transfers,
  transferRecipients,
];

const byName: Record<string, ResourceDefinition> = {};
for (const definition of definitions) {
  byName[definition.name] = definition;
}

const aliases: Record<string, string> = {
  settlement: "settlements",
  settlement_transaction: "settlement_transactions",
  "settlement-transaction": "settlement_transactions",
  transaction: "transactions",
  customer: "customers",
  subaccount: "subaccounts",
  plan: "plans",
  subscription: "subscriptions",
  refund: "refunds",
  dispute: "disputes",
  transfer: "transfers",
  transferrecipient: "transfer_recipients",
  transfer_recipient: "transfer_recipients",
  "transfer-recipient": "transfer_recipients",
  recipient: "transfer_recipients",
};

export function getResource(name: string): ResourceDefinition | undefined {
  const normalized = (name || "").trim().toLowerCase();
  return byName[normalized] ?? byName[aliases[normalized]];
}

export function resourceNames(): string[] {
  return definitions.map((definition) => definition.name);
}
