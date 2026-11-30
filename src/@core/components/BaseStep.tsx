"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { font, palette } from "@/theme/palette";

export type BaseStepProps = {
  steps: string[];
  /** 0-based index of the current step. */
  activeStep: number;
  /** Optional click handler to navigate between steps */
  onStepClick?: (stepIndex: number) => void;
};

/** Row of progress-bar segments with labels — the New -> Review -> Transfer style stepper. */
export default function BaseStep({ steps, activeStep, onStepClick }: BaseStepProps) {
  return (
    <Stack direction="row" spacing={0} sx={{ width: "100%" }}>
      {steps.map((label, i) => (
        <Stack
          key={label}
          spacing={1.5}
          onClick={onStepClick ? () => onStepClick(i) : undefined}
          sx={{
            flex: 1,
            minWidth: 0,
            cursor: onStepClick ? "pointer" : "default",
            alignItems:
              i === 0 ? "flex-start" : i === steps.length - 1 ? "flex-end" : "center",
          }}
        >
          <Box
            sx={{
              width: "100%",
              height: 4,
              borderRadius:
                i === 0
                  ? "999px 0 0 999px"
                  : i === steps.length - 1
                    ? "0 999px 999px 0"
                    : 0,
              bgcolor: i <= activeStep ? palette.info[950] : palette.slate[200],
              transition: "background-color 0.3s ease",
            }}
          />
          <Typography
            sx={{
              fontSize: font.size.md,
              fontWeight: i <= activeStep ? font.weight.bold : font.weight.regular,
              color: i <= activeStep ? palette.info[950] : palette.slate[950],
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            {label}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}
