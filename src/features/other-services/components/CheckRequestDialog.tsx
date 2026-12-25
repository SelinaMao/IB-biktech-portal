"use client";

import { useState, type FormEvent } from "react";
import { Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";

import BaseButton from "@core/components/BaseButton";
import { useListAccountsQuery } from "@/features/account";
import type { CheckRequest } from "../other-services.types";

interface CheckRequestDialogProps {
  title: string;
  onClose: () => void;
  onSave: (draft: CheckRequest) => void;
}

export default function CheckRequestDialog({ title, onClose, onSave }: CheckRequestDialogProps) {
  const { data, isFetching, isError } = useListAccountsQuery(undefined, { refetchOnMountOrArgChange: true });
  const accounts = data?.accounts ?? [];
  const [account, setAccount] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const reversed = Boolean(last) && Number(last) < Number(first);
  const unavailable = isFetching || isError || !accounts.length;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (unavailable || !account || reversed) return;
    onSave({
      id: crypto.randomUUID(),
      date: dayjs().format("DD MMM YYYY, hh:mm A"),
      account,
      detail: last && last !== first ? first + " – " + last : first,
      quantity: Number(last || first) - Number(first) + 1,
      status: "Draft",
    });
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Drafts disappear when you leave this page. Nothing will be sent to the bank.
            </Typography>
            <TextField
              select required label="Account" value={account} disabled={unavailable}
              onChange={(event) => setAccount(event.target.value)}
              error={isError}
              helperText={isFetching ? "Loading accounts..." : isError ? "Unable to load accounts" : !accounts.length ? "No accounts available" : undefined}
            >
              {accounts.map(({ accountNumber }) => (
                <MenuItem key={accountNumber} value={accountNumber}>{accountNumber}</MenuItem>
              ))}
            </TextField>
            <TextField
              required label="First check number" value={first}
              onChange={(event) => setFirst(event.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6 } }}
              helperText="Enter six digits"
            />
            <TextField
              label="Last check number (optional)" value={last}
              onChange={(event) => setLast(event.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6 } }}
              error={reversed}
              helperText={reversed ? "Last number must be at least the first number" : "Leave blank for one check"}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <BaseButton title="Cancel" variant="outlined" onClick={onClose} />
          <BaseButton title="Add draft" type="submit" disabled={unavailable || !account || reversed} />
        </DialogActions>
      </form>
    </Dialog>
  );
}
