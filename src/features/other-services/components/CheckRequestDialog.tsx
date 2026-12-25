"use client";

import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { showToast } from "@core/components/AppToast";
import BaseButton from "@core/components/BaseButton";
import { useListAccountsQuery } from "@/features/account";
import type { AuthenticatorRequest } from "@/features/authenticator";
import { toToastError } from "@/utils/api-error";
import { useCreateStopCheckBookMutation } from "../other-services.api";

interface CheckRequestDialogProps {
  title: string;
  onClose: () => void;
  onCreated: (id: string, authenticator?: AuthenticatorRequest | null) => void;
}

export default function CheckRequestDialog({
  title,
  onClose,
  onCreated,
}: CheckRequestDialogProps) {
  const { data, isFetching, isError } = useListAccountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [createStopCheckBook, { isLoading: isSubmitting }] = useCreateStopCheckBookMutation();

  const accounts = data?.accounts ?? [];
  const [account, setAccount] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");

  const validFirst = /^\d{6}$/.test(first);
  const validLast = !last || /^\d{6}$/.test(last);
  const reversed = Boolean(last) && validFirst && validLast && Number(last) < Number(first);
  const unavailable = isFetching || isError || !accounts.length;
  const canSubmit = !unavailable && Boolean(account) && validFirst && validLast && !reversed && !isSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    try {
      const response = await createStopCheckBook({
        accountNumber: account,
        checkNumberFrom: first,
        checkNumberTo: last || first,
      }).unwrap();
      onCreated(response.id, response.authenticator);
    } catch (error) {
      showToast("error", toToastError(error, "Couldn't submit stop check request"));
    }
  }

  return (
    <Dialog open onClose={isSubmitting ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Enter the check number range to stop. You will authorize this request on your linked phone next.
            </Typography>
            <TextField
              select
              required
              label="Account"
              value={account}
              disabled={unavailable || isSubmitting}
              onChange={(event) => setAccount(event.target.value)}
              error={isError}
              helperText={
                isFetching
                  ? "Loading accounts..."
                  : isError
                    ? "Unable to load accounts"
                    : !accounts.length
                      ? "No accounts available"
                      : undefined
              }
            >
              {accounts.map(({ accountNumber, accountName, ccy }) => (
                <MenuItem key={accountNumber} value={accountNumber}>
                  {accountNumber}
                  {accountName ? ` · ${accountName}` : ""}
                  {ccy ? ` (${ccy})` : ""}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              required
              label="First check number"
              value={first}
              disabled={isSubmitting}
              onChange={(event) => setFirst(event.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6 } }}
              error={Boolean(first) && !validFirst}
              helperText="Enter six digits"
            />
            <TextField
              label="Last check number (optional)"
              value={last}
              disabled={isSubmitting}
              onChange={(event) => setLast(event.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{6}", maxLength: 6 } }}
              error={reversed || (Boolean(last) && !validLast)}
              helperText={
                reversed
                  ? "Last number must be at least the first number"
                  : last && !validLast
                    ? "Enter six digits"
                    : "Leave blank for one check"
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <BaseButton title="Cancel" variant="outlined" disabled={isSubmitting} onClick={onClose} />
          <BaseButton
            title="Submit Request"
            type="submit"
            loading={isSubmitting}
            disabled={!canSubmit}
          />
        </DialogActions>
      </form>
    </Dialog>
  );
}
