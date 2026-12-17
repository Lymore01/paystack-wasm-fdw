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
import { balances } from "./balances.js";
import { balanceLedger } from "./balanceLedger.js";
import { transactionTotals } from "./transactionTotals.js";
import { transactionDetails } from "./transactionDetails.js";
import { splits } from "./splits.js";
import { paymentRequests } from "./paymentRequests.js";
import { dedicatedAccounts } from "./dedicatedAccounts.js";
import { banks } from "./banks.js";
import { countries } from "./countries.js";
import { bankResolutions } from "./bankResolutions.js";
import { bankValidations } from "./bankValidations.js";
import { cardBins } from "./cardBins.js";
import { splitDetails } from "./splitDetails.js";
import { paymentRequestDetails } from "./paymentRequestDetails.js";
import { dedicatedAccountDetails } from "./dedicatedAccountDetails.js";

export type { ResourceDefinition, ScanContextLike } from "./types.js";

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
  balances,
  balanceLedger,
  transactionTotals,
  transactionDetails,
  splits,
  paymentRequests,
  dedicatedAccounts,
  banks,
  countries,
  bankResolutions,
  bankValidations,
  cardBins,
  splitDetails,
  paymentRequestDetails,
  dedicatedAccountDetails,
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
  balance: "balances",
  ledger: "balance_ledger",
  transaction_total: "transaction_totals",
  "transaction-total": "transaction_totals",
  transaction_detail: "transaction_details",
  "transaction-detail": "transaction_details",
  split: "splits",
  payment_request: "payment_requests",
  "payment-request": "payment_requests",
  dedicated_account: "dedicated_accounts",
  "dedicated-account": "dedicated_accounts",
  bank: "banks",
  country: "countries",
  bank_resolution: "bank_resolutions",
  "bank-resolution": "bank_resolutions",
  bank_validation: "bank_validations",
  "bank-validation": "bank_validations",
  card_bin: "card_bins",
  "card-bin": "card_bins",
  split_detail: "split_details",
  "split-detail": "split_details",
  payment_request_detail: "payment_request_details",
  "payment-request-detail": "payment_request_details",
  dedicated_account_detail: "dedicated_account_details",
  "dedicated-account-detail": "dedicated_account_details",
};

export function getResource(name: string): ResourceDefinition | undefined {
  const normalized = (name || "").trim().toLowerCase();
  return byName[normalized] ?? byName[aliases[normalized]];
}

export function resourceNames(): string[] {
  return definitions.map((definition) => definition.name);
}
