"use client";

import React from "react";
import dayjs from "dayjs";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Slide,
  Stack,
  Typography,
} from "@mui/material";
import type { TransitionProps } from "@mui/material/transitions";
import { Ban, CheckCircle2, Clock, X, XCircle } from "lucide-react";

import BaseBlurText from "@core/components/BaseBlurText";
import { useGetInstanceQuery } from "@/features/workflow";
import { formatAccountNumber } from "@/utils/format-account-number";
import { approvalStatusMeta, type ApprovalEntry } from "../approval.types";

/** Slide in from the right transition matching Account TransactionDetails */
const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement<unknown>;
  },
  ref: React.Ref<unknown>,
) {
  return <Slide direction="left" ref={ref} {...props} />;
});

const STATUS_BADGE_STYLE: Record<string, { bgcolor: string; icon: React.ReactNode }> = {
  success: {
    bgcolor: "#36A17E",
    icon: <CheckCircle2 size={13} strokeWidth={2.5} color="#FFFFFF" />,
  },
  error: {
    bgcolor: "#DC2626",
    icon: <XCircle size={13} strokeWidth={2.5} color="#FFFFFF" />,
  },
  warning: {
    bgcolor: "#F59E0B",
    icon: <Clock size={13} strokeWidth={2.5} color="#FFFFFF" />,
  },
  default: {
    bgcolor: "#64748B",
    icon: <Ban size={13} strokeWidth={2.5} color="#FFFFFF" />,
  },
};

function DetailRow({
  label,
  value,
  dottedDivider = false,
}: {
  label: string;
  value: React.ReactNode;
  dottedDivider?: boolean;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <Box
      sx={{
        py: dottedDivider ? 1.6 : 1.35,
        borderBottom: dottedDivider ? "1px dotted #CBD5E1" : "none",
      }}
    >
      <Stack
        direction="row"
        sx={{
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Typography
          sx={{
            fontSize: 13.5,
            color: "#64748B",
            fontWeight: 400,
            lineHeight: 1.5,
            letterSpacing: "0.1px",
            flexShrink: 0,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontSize: 13.5,
            color: "#0F172A",
            fontWeight: 600,
            lineHeight: 1.5,
            textAlign: "right",
            wordBreak: "break-word",
          }}
        >
          {value}
        </Typography>
      </Stack>
    </Box>
  );
}

function SectionSubhead({ title }: { title: string }) {
  return (
    <Typography
      sx={{
        fontSize: 14,
        fontWeight: 700,
        color: "#0F172A",
        mt: 2.5,
        mb: 0.75,
        letterSpacing: "0.1px",
      }}
    >
      {title}
    </Typography>
  );
}

function formatMaybeAccount(acc?: string | null) {
  if (!acc) return "";
  return /^[\d\s-]+$/.test(acc) ? formatAccountNumber(acc) || acc : acc;
}

export interface ApprovalHistoryDetailDialogProps {
  open: boolean;
  onClose: () => void;
  entry: ApprovalEntry | null;
}

export default function ApprovalHistoryDetailDialog({
  open,
  onClose,
  entry,
}: ApprovalHistoryDetailDialogProps) {
  const instanceId = entry?.transactionId || entry?.id;
  const { data: instanceDetail } = useGetInstanceQuery(instanceId ?? "", {
    skip: !open || !instanceId,
  });
  const ctx = (instanceDetail?.context as Record<string, unknown> | undefined) || {};

  if (!entry) return null;

  const statusMeta = approvalStatusMeta(entry.status);
  const badgeStyle = STATUS_BADGE_STYLE[statusMeta.color] ?? STATUS_BADGE_STYLE.default;

  const resolvedAmount = Math.abs(
    entry.amount || Number(ctx.amount ?? ctx.totalAmount ?? ctx.originalAmount ?? 0),
  );
  const resolvedCurrency = (entry.currency || (ctx.currency as string) || "USD").toUpperCase();
  const formattedAmount = resolvedAmount.toLocaleString("en-US", {
    minimumFractionDigits: resolvedCurrency === "KHR" ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const amountDisplay = `-${resolvedCurrency} ${formattedAmount}`;

  const dateSource = entry.creationDate || instanceDetail?.createdAt;
  const formattedDateTime =
    dateSource && dayjs(dateSource).isValid()
      ? dayjs(dateSource).format("D MMM YYYY, hh:mm A")
      : "—";

  const transactionId = entry.transactionId || instanceDetail?.id || entry.id || "—";
  const referenceNo =
    entry.refNo || instanceDetail?.referenceId || (ctx.referenceId as string) || "—";

  const fromAccountName =
    entry.sourceAccountName ||
    (ctx.fromAccountName as string) ||
    (ctx.sourceAccountName as string) ||
    "";
  const fromAccountNo = formatMaybeAccount(
    entry.sourceAccountNo ||
      (ctx.fromAccountNumber as string) ||
      (ctx.sourceAccountNo as string),
  );

  const toAccountName =
    entry.payToName ||
    (ctx.payToName as string) ||
    (ctx.toAccountName as string) ||
    (ctx.beneficiary as string) ||
    "";
  const toAccountNo = formatMaybeAccount(
    entry.payToAccountNo ||
      (ctx.payToAccountNo as string) ||
      (ctx.toAccountNumber as string),
  );

  const bankName =
    (ctx.bankName as string) ||
    (ctx.toBankName as string) ||
    (ctx.bank as string) ||
    "";

  const remarks =
    (ctx.remarks as string) ||
    (ctx.memo as string) ||
    (ctx.description as string) ||
    "";

  const rejectReason =
    entry.rejectReason ||
    (ctx.rejectReason as string) ||
    (ctx.reason as string) ||
    "";

  const transferTitle = toAccountName
    ? `Transfer to ${toAccountName}`
    : entry.transactionType || "Transaction";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      TransitionComponent={Transition}
      slotProps={{
        backdrop: {
          sx: { bgcolor: "rgba(15, 23, 42, 0.4)" },
        },
        paper: {
          sx: {
            position: "fixed",
            top: { xs: 8, sm: 8, md: 14 },
            right: { xs: 8, sm: 8, md: 14 },
            bottom: { xs: 8, sm: 8, md: 14 },
            m: 0,
            width: { xs: "calc(100vw - 16px)", sm: 429 },
            maxWidth: 429,
            height: {
              xs: "calc(100vh - 16px)",
              sm: "calc(100vh - 16px)",
              md: "calc(100vh - 28px)",
            },
            maxHeight: 976,
            borderRadius: "24px",
            bgcolor: "#FFFFFF",
            p: { xs: 2.5, sm: "28px 24px" },
            boxSizing: "border-box",
            boxShadow: "0px 20px 40px rgba(15, 23, 42, 0.16)",
            overflowY: "auto",
          },
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* Header: Title and Close icon */}
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3,
          }}
        >
          <Typography
            sx={{
              fontSize: 19,
              fontWeight: 700,
              color: "#0F172A",
              lineHeight: 1.3,
              letterSpacing: "-0.2px",
            }}
          >
            Transaction details
          </Typography>

          <IconButton
            onClick={onClose}
            size="small"
            aria-label="close"
            sx={{
              color: "#64748B",
              p: 0.75,
              borderRadius: "8px",
              "&:hover": { bgcolor: "#F1F5F9" },
            }}
          >
            <X size={18} />
          </IconButton>
        </Stack>

        {/* Transfer To and Status Badge */}
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1.5,
            mb: 1.25,
          }}
        >
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 500,
              color: "#0F172A",
              lineHeight: 1.4,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {transferTitle}
          </Typography>

          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.6,
              bgcolor: badgeStyle.bgcolor,
              color: "#FFFFFF",
              borderRadius: "6px",
              px: 1.45,
              py: 1.45,
              fontSize: 11.5,
              fontWeight: 600,
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            {badgeStyle.icon}
            <span>{statusMeta.label}</span>
          </Box>
        </Stack>

        {/* Big Amount */}
        <Typography
          sx={{
            fontSize: 30,
            fontWeight: 800,
            color: "#D32F2F",
            lineHeight: 1.2,
            letterSpacing: "-0.5px",
            mb: 1,
          }}
        >
          <BaseBlurText>{amountDisplay}</BaseBlurText>
        </Typography>

        {/* Date and Time */}
        <Typography
          sx={{
            fontSize: 13,
            color: "#64748B",
            lineHeight: 1.4,
            mb: 1,
          }}
        >
          {formattedDateTime}
        </Typography>

        {/* Section Heading: Transaction Details */}
        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 700,
            color: "#0F172A",
            mt: 3.5,
            mb: 1.5,
            letterSpacing: "0.1px",
          }}
        >
          Transaction Details
        </Typography>

        {/* Details list */}
        <Stack spacing={0}>
          <DetailRow label="Transaction ID" value={transactionId} dottedDivider />
          <DetailRow label="Reference no." value={referenceNo} />

          {(fromAccountName || fromAccountNo) && (
            <>
              <SectionSubhead title="From" />
              <DetailRow label="Account Name" value={fromAccountName} />
              <DetailRow label="Account No" value={fromAccountNo} />
            </>
          )}

          {(toAccountName || toAccountNo || bankName) && (
            <>
              <SectionSubhead title="To" />
              <DetailRow label="Account Name" value={toAccountName} />
              <DetailRow
                label="Account No"
                value={toAccountNo}
                dottedDivider={!bankName}
              />
              <DetailRow label="Bank" value={bankName} dottedDivider />
            </>
          )}

          <DetailRow
            label="Debit amount"
            value={`${resolvedCurrency} ${formattedAmount}`}
            dottedDivider
          />
          <DetailRow label="Remarks" value={remarks} />
          {entry.status === "REJECTED" && (
            <DetailRow label="Rejection reason" value={rejectReason} />
          )}
        </Stack>

        {/* Close Button */}
        <Stack spacing={1.5} sx={{ mt: 4.5, mb: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={onClose}
            sx={{
              height: 42,
              borderRadius: "10px",
              borderColor: "#E2E8F0",
              color: "#0F172A",
              bgcolor: "#FFFFFF",
              textTransform: "none",
              fontSize: 13.5,
              fontWeight: 600,
              boxShadow: "none",
              "&:hover": {
                borderColor: "#CBD5E1",
                bgcolor: "#F8FAFC",
              },
            }}
          >
            Close
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
