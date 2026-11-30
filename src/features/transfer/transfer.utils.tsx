import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { palette } from "@/theme/palette";
import { formatAccountNumber } from "@/utils/format-account-number";
import type { CoreAccountEntry } from "@/features/account";
import { USD_TO_KHR_RATE } from "@/features/dashboard/dashboard.data";
import dayjs from "dayjs";
import type {
  CalculateTransferResult,
  DayOfWeek,
  TransferAccount,
  TransferFrequency,
  TransferSchedule,
} from "./transfer.types";
import type { TransferPreviewField, TransferReviewRow } from "./components/PreviewTransfer";

export const CURRENCY_OPTIONS = [
  { value: "KHR", label: "៛", name: "Khmer Riel", flag: "/branding/flags/km.svg" },
  { value: "USD", label: "USD", name: "US Dollar", flag: "/assets/icons/usd.svg" },
];

/** Display label for a currency value (e.g. for interpolating into summary/success text). */
export function currencyLabel(ccy: string) {
  return CURRENCY_OPTIONS.find((o) => o.value === ccy)?.label ?? ccy;
}

export function accountOptionLabel(account: TransferAccount) {
  return (
    <Box sx={{ textAlign: "left" }}>
      <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{account.name}</Typography>
      <Typography variant="caption" sx={{ color: palette.slate[400] }}>
        {formatAccountNumber(account.number)} |{" "}
        <Box component="span" sx={{ color: palette.navy[800], fontWeight: 600 }}>
          {account.balance}
        </Box>{" "}
        {account.currency}
      </Typography>
    </Box>
  );
}

/** Maps accounts to BaseSelect options with the two-line name/number/balance label. */
export function accountSelectOptions(accounts: TransferAccount[]) {
  return accounts.map((a) => ({ value: a.id, label: accountOptionLabel(a) }));
}

export function findAccount(accounts: TransferAccount[], id: string) {
  return accounts.find((a) => a.id === id);
}

/** Resolves a beneficiary name from an "Other BiKTECH BANK" account number against the mock directory. */
export function findOtherSmeBankAccountName(
  directory: { number: string; name: string }[],
  accountNumber: string,
) {
  const clean = accountNumber.replace(/\s+/g, "");
  return directory.find(
    (entry) => entry.number.replace(/\s+/g, "") === clean || entry.number === accountNumber,
  )?.name;
}

/** Maps a live `POST bank/accounts` row to the shape BaseSelect's account options expect. */
export function mapAccountEntry(entry: CoreAccountEntry | any): TransferAccount {
  const rawBalance =
    entry?.availableBalance ??
    entry?.balance ??
    entry?.currentBalance ??
    entry?.amount ??
    0;

  const num =
    typeof rawBalance === "number"
      ? rawBalance
      : parseFloat(String(rawBalance).replace(/,/g, ""));

  const formattedBalance = !isNaN(num)
    ? num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : String(rawBalance ?? "0.00");

  return {
    id: entry.accountNumber,
    name: entry.accountName,
    number: entry.accountNumber,
    balance: formattedBalance,
    currency: entry.ccy || entry.currency || "USD",
  };
}

/** The Review step's "Amount" preview box — amount on the left, currency on the right. */
export function amountPreviewValue(amount: string, currency: string) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
      <Box component="span">{amount || "-"}</Box>
      <Box component="span" sx={{ color: palette.slate[400] }}>
        {currencyLabel(currency)}
      </Box>
    </Box>
  );
}

/** "1,250.5" -> 1250.5; anything that is not a positive amount with at most 2 decimals -> NaN. */
export function parseTransferAmount(value: string) {
  const plain = value.replace(/,/g, "");
  const parsed = Number(plain);
  return parsed > 0 && /^\d+(\.\d{1,2})?$/.test(plain) ? parsed : Number.NaN;
}

/** 1250.5 -> "1,250.50" (riel has no cents to pad). */
export function formatAmount(amount: number, currency: string) {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: currency === "KHR" ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** 1250.5, "USD" -> "1,250.50 USD"; a missing amount -> "-". */
export function formatMoney(amount: number | null | undefined, currency: string) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "-";
  return `${formatAmount(amount, currency)} ${currencyLabel(currency)}`;
}

/**
 * The Review step's Summary, as payment-service priced it. The labels are there before the
 * price is, so the card keeps its shape while it loads.
 */
export function quoteSummaryRows(quote: CalculateTransferResult | null): TransferReviewRow[] {
  return [
    { label: "Amount Transferred", value: quote ? formatMoney(quote.amount, quote.currency) : "-" },
    { label: "Transaction ID", value: "#TRX-28491024" },
    { label: "Reference no", value: "SSM0499765223000" },
    { label: "Debit amount", value: quote ? formatMoney(quote.totalAmount, quote.originalCurrency) : "-" },
    { label: "Credit Amount", value: quote ? formatMoney(quote.receivedAmount, quote.receivedCurrency) : "-" },
  ];
}


/**
 * Amount/Fee/Exchange-Rate/Debit-Amount rows for the Review step's "Summary"
 * card. There's no fee model yet, so Fee is always 0; Exchange Rate is the
 * informational USD/KHR reference rate (mirrors the dashboard's Exchange
 * Rates card), not a live conversion of the transfer's own currency.
 */
export function buildTransferSummaryRows(amount: string, currency: string): TransferReviewRow[] {
  const amountLabel = amount ? `${amount} ${currencyLabel(currency)}` : "-";
  return [
    { label: "Amount Transferred", value: amountLabel },
    { label: "Transaction ID", value: "#TRX-28491024" },
    { label: "Reference no", value: "SSM0499765223000" },
    { label: "Debit amount", value: amountLabel },
  ];
}

/**
 * Builds the backend `TransferSchedule` payload from form values.
 * Returns undefined if scheduling is not enabled or date is missing.
 */
export function buildTransferSchedule(values: {
  scheduleTransfer?: boolean;
  frequency?: string;
  scheduleDate?: string;
  endDate?: string;
  name?: string;
}): TransferSchedule | undefined {
  if (!values.scheduleTransfer && !values.scheduleDate) return undefined;

  let frequency: TransferFrequency = "ONCE";
  const freqLower = (values.frequency ?? "").toLowerCase();
  if (freqLower.includes("week")) frequency = "WEEKLY";
  else if (freqLower.includes("month")) frequency = "MONTHLY";
  else frequency = "ONCE";

  const dateStr = values.scheduleDate || dayjs().format("YYYY-MM-DD");
  const parsed = dayjs(dateStr);
  const startDate = parsed.isValid() ? parsed.format("YYYY-MM-DD") : dateStr;

  let dateTime: string;
  if (parsed.isValid()) {
    const isMidnight = parsed.hour() === 0 && parsed.minute() === 0 && parsed.second() === 0;
    if (!isMidnight) {
      dateTime = parsed.format("YYYY-MM-DDTHH:mm:ss");
    } else if (parsed.isSame(dayjs(), "day")) {
      dateTime = `${startDate}T${dayjs().add(5, "minute").format("HH:mm:ss")}`;
    } else {
      dateTime = `${startDate}T08:00:00`;
    }
  } else {
    dateTime = `${dateStr}T08:00:00`;
  }

  const dayOfWeek =
    frequency === "WEEKLY" && parsed.isValid()
      ? (parsed.format("dddd").toUpperCase() as DayOfWeek)
      : undefined;

  const parsedEnd = values.endDate ? dayjs(values.endDate) : null;
  const endDate =
    frequency !== "ONCE" && values.endDate
      ? parsedEnd?.isValid()
        ? parsedEnd.format("YYYY-MM-DD")
        : values.endDate
      : undefined;

  return {
    frequency,
    startDate,
    dateTime,
    ...(dayOfWeek ? { dayOfWeek } : {}),
    ...(endDate ? { endDate } : {}),
    ...(values.name ? { name: values.name.slice(0, 50) } : {}),
  };
}

/** Validates schedule fields when scheduled transfer is enabled. */
export function isTransferScheduleValid(values: {
  scheduleTransfer?: boolean;
  frequency?: string;
  scheduleDate?: string;
  endDate?: string;
}): boolean {
  if (!values.scheduleTransfer) return true;
  if (!values.scheduleDate) return false;

  const start = dayjs(values.scheduleDate);
  if (!start.isValid()) return false;

  const isOneTime = !values.frequency || values.frequency === "one-time";
  const minDay = isOneTime ? dayjs().add(1, "day") : dayjs();
  if (start.isBefore(minDay, "day")) return false;

  if (values.endDate && values.frequency !== "one-time") {
    const end = dayjs(values.endDate);
    if (!end.isValid() || end.isBefore(start, "day")) return false;
  }

  return true;
}

/** Builds preview rows for scheduled transfer details. */
export function buildSchedulePreviewFields(values: {
  scheduleTransfer?: boolean;
  frequency?: string;
  scheduleDate?: string;
  endDate?: string;
}): TransferPreviewField[] {
  if (!values.scheduleTransfer) return [];

  const parsedStart = values.scheduleDate ? dayjs(values.scheduleDate) : null;
  const frequencyValue =
    values.frequency === "weekly"
      ? parsedStart?.isValid()
        ? `Weekly (Every ${parsedStart.format("dddd")})`
        : "Weekly"
      : values.frequency === "monthly"
        ? "Monthly"
        : values.frequency === "recurring"
          ? "Recurring"
          : "One-time";

  return [
    { label: "Frequency", value: frequencyValue },
    { label: "Start Date", value: values.scheduleDate || "Immediately" },
    ...(values.frequency !== "one-time" && values.endDate
      ? [{ label: "End Date", value: values.endDate }]
      : []),
  ];
}
