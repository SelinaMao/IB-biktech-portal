"use client";

import { useState } from "react";
import { Chip, MenuItem, Stack, Typography, type ChipProps } from "@mui/material";

import BaseCard from "@core/components/BaseCard";
import BaseFilter from "@core/components/BaseFilter";
import BaseFilterButton from "@core/components/BaseFilterButton";
import BaseSearchButton from "@core/components/BaseSearchButton";
import BaseTable, { type BaseTableColumn } from "@core/components/BaseTable";
import { palette } from "@/theme/palette";
import type { CheckRequest, CheckService } from "../other-services.types";

interface CheckRequestsTableProps {
  service: CheckService;
  entries: CheckRequest[];
  loading?: boolean;
}

export const statusColors: Record<NonNullable<CheckRequest["status"]>, ChipProps["color"]> = {
  "Awaiting phone authorization": "default",
  Submitted: "info",
  "Pending back-office approval": "warning",
  Approved: "success",
  Rejected: "error",
  "Ready Pick Up": "primary",
};

const normalize = (value: string) => value.toLowerCase().replace(/\s/g, "");

export default function CheckRequestsTable({
  service,
  entries,
  loading = false,
}: CheckRequestsTableProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const stop = service === "stop";
  const unit = stop ? "check" : "book";
  const query = normalize(search);
  const rows = entries.filter(
    (row) =>
      (!status || row.status === status) &&
      (normalize(row.reference ?? "").includes(query) || normalize(row.account).includes(query)),
  );

  const columns: BaseTableColumn<CheckRequest>[] = [
    {
      key: "reference",
      header: "Reference / Date",
      render: (row) => (
        <Stack>
          {row.reference ?? "—"}
          <Typography variant="caption" color="text.secondary">
            {row.date}
          </Typography>
        </Stack>
      ),
    },
    { key: "account", header: "Account", render: (row) => row.account },
    { key: "detail", header: stop ? "Check number(s)" : "Pickup branch", render: (row) => row.detail },
    {
      key: "quantity",
      header: "Quantity",
      render: (row) => row.quantity + " " + unit + (row.quantity === 1 ? "" : "s"),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => row.status
        ? <Chip size="small" color={statusColors[row.status]} label={row.status} />
        : "—",
    },
  ];

  return (
    <BaseCard sx={{ borderRadius: "16px", p: 3 }}>
      <Stack direction="row" flexWrap="wrap" gap={1.5} mb={2}>
        <BaseSearchButton
          placeholder="Search by reference or account"
          value={search}
          onChange={setSearch}
          sx={{ width: { xs: "100%", sm: 320 } }}
        />
        <BaseFilterButton
          label={status || "All statuses"}
          active={Boolean(status)}
          open={Boolean(anchorEl)}
          onClick={(event) => setAnchorEl(event.currentTarget)}
        />
        <BaseFilter anchorEl={anchorEl} onClose={() => setAnchorEl(null)} width={180}>
          {["", ...Object.keys(statusColors)].map((option) => (
            <MenuItem
              key={option}
              selected={status === option}
              onClick={() => {
                setStatus(option);
                setAnchorEl(null);
              }}
            >
              {option || "All statuses"}
            </MenuItem>
          ))}
        </BaseFilter>
      </Stack>
      <BaseTable
        columns={columns}
        rows={rows}
        isLoading={loading}
        getRowKey={(row) => row.id}
        rounded={false}
        headerBgColor={palette.slate[100]}
        emptyTitle={query || status ? "No matching requests" : "No requests yet"}
        emptyDescription={
          query || status
            ? "Try a different search or status filter."
            : stop
              ? "Submit a stop check request to see it listed here."
              : "Submit a checkbook request to see it listed here."
        }
      />
    </BaseCard>
  );
}
