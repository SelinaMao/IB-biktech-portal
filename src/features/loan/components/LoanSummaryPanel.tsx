"use client";

import { useMemo } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { DollarSign } from "lucide-react";

import BaseBlurText from "@core/components/BaseBlurText";
import BaseIconBadge from "@core/components/BaseIconBadge";
import CardBorderAccent from "@core/components/CardBorderAccent";
import CategoryDonutChart, { type CategoryDonutDatum } from "@core/components/CategoryDonutChart";
import { font, padding, palette, radius } from "@/theme/palette";
import { getLoanIndicatorColor, type LoanEntry } from "./LoansSidebar";

// Matches DEFAULT_PIE_COLORS[0] — the donut's own mint-green for the first slot.
const SUMMARY_ACCENT_COLOR = "#5AC0A0";

export type LoanSummaryPanelProps = {
  loans: LoanEntry[];
  totalKHR: number;
  totalUSD: number;
};

/** Formats dynamic amount as "293,000.00 USD" or "120,293,000.00 KHR" */
function formatCurrencySuffix(amount: number, ccy: "USD" | "KHR"): string {
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${ccy}`;
}

/**
 * Default right-column view before a loan is picked: "N loans" donut plus
 * the KHR/USD outstanding totals — the compact counterpart to
 * LoanDetailCard's selected-loan header. Mirrors AccountSummaryPanel.
 */
export default function LoanSummaryPanel({ loans, totalKHR, totalUSD }: LoanSummaryPanelProps) {
  const pieData = useMemo<CategoryDonutDatum[]>(() => {
    if (!loans || loans.length === 0) return [];
    // Same resolver as LoansSidebar's cards and the selected-loan accent,
    // so a given loan is always the same color everywhere on the page.
    return loans.map((loan, index) => ({
      name: loan.name || `Loan ${index + 1}`,
      value: 1,
      color: getLoanIndicatorColor(loan, index),
      tooltipLabel: `${(Number(loan.balance) || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} | ${loan.currency === "KHR" ? "KHR" : "USD"}`,
    }));
  }, [loans]);

  return (
    <Box
      sx={{
        position: "relative",
        height: "196px",
        bgcolor: "#FFFFFF",
        borderRadius: `${radius.xl}px`,
        border: `1px solid ${palette.slate[200]}`,
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
        p: `${padding.xxl}px`,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <CardBorderAccent color={SUMMARY_ACCENT_COLOR} type="bottom-left" radius={radius.xl} length={70} strokeWidth={3} />
      <Typography
        sx={{
          fontSize: { xs: 18, sm: 20 },
          fontWeight: 700,
          color: palette.slate[900],
          lineHeight: 1.25,
        }}
      >
        Loan Summary
      </Typography>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ flexWrap: "wrap", gap: { xs: 2, sm: 3 }, flex: 1 }}
      >
        <Stack direction="row" alignItems="center" spacing={3}>
          <BaseIconBadge
            direction="income"
            bgColor="#FFF4E8"
            icon={<Box component="img" src="/assets/icons/khr.svg" alt="" width={22} height={22} />}
          />
          <Box>
            <Typography sx={{ fontSize: 13, color: "#64748B", fontWeight: 400, lineHeight: 1.2 }}>
              KHR
            </Typography>
            <Typography sx={{ fontSize: font.size.xxl, fontWeight: 600, color: "#0F172A", mt: 0.25, lineHeight: 1.2 }}>
              <BaseBlurText>{formatCurrencySuffix(totalKHR, "KHR")}</BaseBlurText>
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={3}>
          <BaseIconBadge direction="income" bgColor="#EAF6EE" icon={<DollarSign color="#16A34A" size={18} />} />
          <Box>
            <Typography sx={{ fontSize: 13, color: "#64748B", fontWeight: 400, lineHeight: 1.2 }}>
              USD
            </Typography>
            <Typography sx={{ fontSize: font.size.xxl, fontWeight: 600, color: "#0F172A", mt: 0.25, lineHeight: 1.2 }}>
              <BaseBlurText>{formatCurrencySuffix(totalUSD, "USD")}</BaseBlurText>
            </Typography>
          </Box>
        </Stack>

        <Stack alignItems="center" justifyContent="center">
          <CategoryDonutChart
            data={pieData}
            size={120}
            thickness={20}
            cornerRadius={12}
            paddingAngle={-15}
            centerValue={loans.length}
            centerLabel={loans.length === 1 ? "loan" : "loans"}
            centerColor={palette.slate[900]}
          />
        </Stack>
      </Stack>
    </Box>
  );
}
