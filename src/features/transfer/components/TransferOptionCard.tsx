"use client";

import Link from "next/link";
import { Box, Stack, Typography } from "@mui/material";
import { ChevronRight } from "lucide-react";

import { palette, radius } from "@/theme/palette";
import BaseCard from "@core/components/BaseCard";
import type { TransferOption } from "../transfer.types";
import BaseIconBadge from "@/@core/components/BaseIconBadge";

export default function TransferOptionCard({
  option,
  onClick,
}: {
  option: TransferOption;
  /** When provided, the card opens an inline view via this instead of navigating. */
  onClick?: () => void;
}) {
  const isDisabled = Boolean(option.disabled);
  const asButton = !isDisabled && Boolean(onClick);

  return (
    <BaseCard
      component={isDisabled ? "div" : asButton ? "button" : Link}
      type={asButton ? "button" : undefined}
      href={isDisabled || asButton ? undefined : `/transfer/${option.slug}`}
      onClick={asButton ? onClick : undefined}
      aria-disabled={isDisabled || undefined}
      sx={{
        display: "block",
        width: "100%",
        bgcolor: isDisabled ? palette.slate[100] : undefined,
        border: `1px solid ${palette.slate[200]}`,
        borderRadius: `${radius.xl}px`,
        font: "inherit",
        textDecoration: "none",
        textAlign: "left",
        cursor: isDisabled ? "not-allowed" : "pointer",
        transition: "box-shadow 0.2s ease, border-color 0.2s ease",
        "&:hover": isDisabled ? {} : { boxShadow: 2 },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              border: 0,
              bgcolor: isDisabled ? palette.slate[200] : palette.hover[10],
              borderRadius: "50%",
              flexShrink: 0,
              color: isDisabled ? palette.slate[400] : palette.primary[600],
              display: "grid",
              placeItems: "center",
              filter: isDisabled ? "grayscale(100%)" : undefined,
              opacity: isDisabled ? 0.6 : 1,
            }}
          >
            <BaseIconBadge
              direction="income"
              size={40}
              bgColor={isDisabled ? palette.slate[200] : palette.hover[10]}
              color={isDisabled ? palette.slate[400] : palette.primary[600]}
              icon={option.icon}
            />
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
            <Typography sx={{ fontWeight: 600, fontSize: 14, color: isDisabled ? palette.slate[400] : "text.primary" }}>
              {option.label}
            </Typography>
            {/* <ChevronRight size={18} color={palette.slate[400]} style={{ flexShrink: 0 ,marginTop:4}} /> */}
          </Stack>
          <Typography
            variant="caption"
            sx={{ display: "block", mt: 0.25, color: palette.slate[400], marginTop: 4 }}
          >
            {option.description}
          </Typography>
        </Box>
      </Stack>
    </BaseCard>
  );
}
