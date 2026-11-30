"use client";

import React from "react";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { Calendar, X } from "lucide-react";
import dayjs from "dayjs";

export type TransferScheduleValues = {
  enabled: boolean;
  frequency: "one-time" | "weekly" | "monthly" | string;
  timing?: "today" | "later" | "weekly" | string;
  startDate: string;
  endDate?: string;
  endCondition?: "after-transfers" | "no-end-date" | string;
  afterTransfersCount?: number;
};

export const DEFAULT_SCHEDULE_VALUES: TransferScheduleValues = {
  enabled: false,
  frequency: "one-time",
  startDate: "",
  endDate: "",
};

export type TransferScheduleSectionProps = {
  values?: TransferScheduleValues;
  onChange?: (next: TransferScheduleValues) => void;
  // Fallbacks for individual prop binding
  enabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  frequency?: "one-time" | "weekly" | "monthly" | string;
  onFrequencyChange?: (val: any) => void;
  timing?: "today" | "later" | "weekly" | string;
  onTimingChange?: (val: any) => void;
  startDate?: string;
  onStartDateChange?: (val: string) => void;
  endDate?: string;
  onEndDateChange?: (val: string) => void;
  endCondition?: "after-transfers" | "no-end-date" | string;
  onEndConditionChange?: (val: any) => void;
  afterTransfersCount?: number;
  disabled?: boolean;
};

const radioSx = {
  color: "#CBD5E1",
  "&.Mui-checked": {
    color: "#2E937A",
  },
  p: 0.75,
};

function formatPickerDate(value: string) {
  if (!value) return { raw: "", display: "" };
  const cleaned = value.replace(/^Today,\s*/i, "").trim();
  const parsed = dayjs(cleaned);
  return {
    raw: parsed.isValid() ? parsed.format("YYYY-MM-DD") : "",
    display: parsed.isValid() ? parsed.format("DD MMM YYYY") : value,
  };
}

function ScheduleDateField({
  label,
  placeholder,
  value,
  minDate,
  disabled,
  clearable,
  helperText,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  minDate: string;
  disabled?: boolean;
  clearable?: boolean;
  helperText?: string;
  onChange: (formatted: string) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { raw, display } = React.useMemo(() => formatPickerDate(value), [value]);

  const openPicker = () => {
    if (disabled) return;
    try {
      if (inputRef.current && "showPicker" in inputRef.current) {
        inputRef.current.showPicker();
        return;
      }
    } catch {
      // Fallback
    }
    inputRef.current?.focus();
  };

  return (
    <Box>
      <Typography sx={{ fontSize: 14, fontWeight: 500, color: "#0F172A", mb: 1 }}>
        {label}
      </Typography>
      <Box
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-label={placeholder}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          height: 48,
          borderRadius: "10px",
          border: "1px solid #CBD5E1",
          bgcolor: "#FFFFFF",
          px: 2,
          gap: 1.5,
          cursor: disabled ? "default" : "pointer",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
          "&:hover": {
            borderColor: disabled ? "#CBD5E1" : "#94A3B8",
          },
          "&:focus-visible, &:focus-within": {
            borderColor: "#2764A5",
            outline: "none",
            boxShadow: "0 0 0 2px rgba(39, 100, 165, 0.15)",
          },
        }}
      >
        <Calendar size={18} color="#0F172A" strokeWidth={1.75} style={{ flexShrink: 0 }} />
        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 400,
            color: display ? "#0F172A" : "#64748B",
            userSelect: "none",
            flexGrow: 1,
          }}
        >
          {display || placeholder}
        </Typography>
        {clearable && display && !disabled && (
          <Box
            component="button"
            type="button"
            aria-label={`Clear ${label}`}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            sx={{
              position: "relative",
              zIndex: 2,
              display: "grid",
              placeItems: "center",
              p: 0.5,
              border: 0,
              bgcolor: "transparent",
              color: "#64748B",
              cursor: "pointer",
              borderRadius: "50%",
              "&:hover": { bgcolor: "#F1F5F9", color: "#0F172A" },
            }}
          >
            <X size={16} />
          </Box>
        )}
        <input
          ref={inputRef}
          type="date"
          disabled={disabled}
          value={raw}
          min={minDate}
          onChange={(e) => {
            const val = e.target.value;
            if (val) {
              const formatted = dayjs(val).isValid() ? dayjs(val).format("DD MMM YYYY") : val;
              onChange(formatted);
            } else {
              onChange("");
            }
          }}
          style={{
            position: "absolute",
            opacity: 0,
            inset: 0,
            width: "100%",
            height: "100%",
            cursor: disabled ? "default" : "pointer",
          }}
        />
      </Box>
      {helperText && (
        <Typography sx={{ fontSize: 12.5, color: "#64748B", mt: 0.75, px: 0.5 }}>
          {helperText}
        </Typography>
      )}
    </Box>
  );
}

export default function TransferScheduleSection(props: TransferScheduleSectionProps) {
  const {
    values,
    onChange,
    enabled = values?.enabled ?? false,
    onToggle,
    frequency = values?.frequency ?? "one-time",
    onFrequencyChange,
    startDate = values?.startDate ?? "",
    onStartDateChange,
    endDate = values?.endDate ?? "",
    onEndDateChange,
    disabled = false,
  } = props;

  const handleToggle = (checked: boolean) => {
    if (onToggle) onToggle(checked);
    if (onChange && values) onChange({ ...values, enabled: checked });
  };

  const handleFrequency = (val: string) => {
    if (onFrequencyChange) onFrequencyChange(val);
    if (val === "one-time" && endDate) {
      if (onEndDateChange) onEndDateChange("");
    }
    const shouldMoveToTomorrow =
      val === "one-time" &&
      Boolean(rawStartDate) &&
      dayjs(rawStartDate).isBefore(tomorrow, "day");
    const nextStartDate = shouldMoveToTomorrow ? dayjs(tomorrow).format("DD MMM YYYY") : startDate;
    if (shouldMoveToTomorrow && onStartDateChange) {
      onStartDateChange(nextStartDate);
    }
    if (onChange && values) {
      onChange({
        ...values,
        frequency: val,
        ...(shouldMoveToTomorrow ? { startDate: nextStartDate } : {}),
        ...(val === "one-time" ? { endDate: "" } : {}),
      });
    }
  };

  const handleEndDate = (val: string) => {
    if (onEndDateChange) onEndDateChange(val);
    if (onChange && values) onChange({ ...values, endDate: val });
  };

  const handleStartDate = (val: string) => {
    if (onStartDateChange) onStartDateChange(val);
    const shouldClearEnd =
      Boolean(endDate) &&
      Boolean(val) &&
      dayjs(endDate).isValid() &&
      dayjs(val).isValid() &&
      dayjs(endDate).isBefore(dayjs(val), "day");

    if (shouldClearEnd && onEndDateChange) {
      onEndDateChange("");
    }
    if (onChange && values) {
      onChange({
        ...values,
        startDate: val,
        ...(shouldClearEnd ? { endDate: "" } : {}),
      });
    }
  };

  const normalizedFrequency =
    frequency === "weekly"
      ? "weekly"
      : frequency === "monthly"
      ? "monthly"
      : "one-time";

  const { raw: rawStartDate } = React.useMemo(() => formatPickerDate(startDate), [startDate]);
  const today = dayjs().format("YYYY-MM-DD");
  const tomorrow = dayjs().add(1, "day").format("YYYY-MM-DD");
  const minStartDate = normalizedFrequency === "one-time" ? tomorrow : today;

  const weeklyHelper = React.useMemo(() => {
    if (normalizedFrequency !== "weekly" || !rawStartDate) return undefined;
    const parsed = dayjs(rawStartDate);
    return parsed.isValid() ? `Runs every ${parsed.format("dddd")}` : undefined;
  }, [normalizedFrequency, rawStartDate]);

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", py: 0.5 }}>
        <Typography sx={{ fontWeight: 600, fontSize: 15, color: "#0F172A" }}>
          Schedule
        </Typography>
        <Switch
          checked={enabled}
          disabled={disabled}
          onChange={(e) => handleToggle(e.target.checked)}
          sx={{
            width: 46,
            height: 28,
            p: 0,
            "& .MuiSwitch-switchBase": {
              p: 0,
              m: "3px",
              transitionDuration: "200ms",
              "&.Mui-checked": {
                transform: "translateX(18px)",
                color: "#FFFFFF",
                "& + .MuiSwitch-track": {
                  backgroundColor: "#2E937A",
                  opacity: 1,
                  border: 0,
                },
              },
            },
            "& .MuiSwitch-thumb": {
              boxSizing: "border-box",
              width: 22,
              height: 22,
              boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
            },
            "& .MuiSwitch-track": {
              borderRadius: 14,
              backgroundColor: "#CBD5E1",
              opacity: 1,
              transition: "background-color 200ms",
            },
          }}
        />
      </Stack>

      {enabled && (
        <>
          <Box sx={{ borderBottom: "1px solid #EDEDEC", my: 2 }} />
          <Stack spacing={2.5}>
            {/* Frequency */}
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 500, color: "#0F172A", mb: 0.75 }}>
                Frequency
              </Typography>
              <RadioGroup
                row
                value={normalizedFrequency}
                onChange={(e) => handleFrequency(e.target.value)}
              >
                <FormControlLabel
                  value="one-time"
                  control={<Radio sx={radioSx} />}
                  label={<Typography sx={{ fontSize: 14, color: "#334155", fontWeight: 400 }}>One-time</Typography>}
                  sx={{ mr: { xs: 2, sm: 3.5 } }}
                />
                <FormControlLabel
                  value="weekly"
                  control={<Radio sx={radioSx} />}
                  label={<Typography sx={{ fontSize: 14, color: "#334155", fontWeight: 400 }}>Weekly</Typography>}
                  sx={{ mr: { xs: 2, sm: 3.5 } }}
                />
                <FormControlLabel
                  value="monthly"
                  control={<Radio sx={radioSx} />}
                  label={<Typography sx={{ fontSize: 14, color: "#334155", fontWeight: 400 }}>Monthly</Typography>}
                />
              </RadioGroup>
            </Box>

            {/* Start date */}
            <ScheduleDateField
              label="Start Date"
              placeholder="Select Date"
              value={startDate}
              minDate={minStartDate}
              disabled={disabled}
              helperText={weeklyHelper}
              onChange={handleStartDate}
            />

            {/* End date (optional for recurring schedules) */}
            {normalizedFrequency !== "one-time" && (
              <ScheduleDateField
                label="End Date (Optional)"
                placeholder="No end date"
                value={endDate}
                minDate={rawStartDate || today}
                disabled={disabled}
                clearable
                onChange={handleEndDate}
              />
            )}
          </Stack>
        </>
      )}
    </Box>
  );
}
