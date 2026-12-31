"use client";

import { useState, type FormEvent } from "react";
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, Divider, IconButton,
  Stack, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import { Ban, Files, FileText, X } from "lucide-react";

import { showToast } from "@core/components/AppToast";
import BaseButton from "@core/components/BaseButton";
import BaseStep from "@core/components/BaseStep";
import BaseInput from "@core/form/BaseInput";
import BaseSelect from "@core/form/BaseSelect";
import { useListAccountsQuery } from "@/features/account";
import type { AuthenticatorRequest } from "@/features/authenticator";
import { toToastError } from "@/utils/api-error";
import { useCreateStopCheckBookMutation } from "../other-services.api";

import type { CheckBookBackendStatus, CheckRequestStatusLabel } from "../other-services.types";
import { statusColors } from "./CheckRequestsTable";

interface CheckRequestDialogProps {
  title: string;
  confirmation: string;
  status?: CheckRequestStatusLabel;
  authorizing: boolean;
  onClose: () => void;
  onCreated: (id: string, authenticator?: AuthenticatorRequest | null, status?: CheckBookBackendStatus) => void;
}

function formatCheckNumber(value: string) {
  return /^\d{1,6}$/.test(value) ? value.padStart(6, "0") : value;
}

export default function CheckRequestDialog({
  title, confirmation, status, authorizing, onClose, onCreated,
}: CheckRequestDialogProps) {
  const { data, isFetching, isError, refetch } = useListAccountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [createStopCheckBook, { isLoading: isSubmitting }] = useCreateStopCheckBookMutation();
  const accounts = data?.accounts ?? [];
  const [account, setAccount] = useState("");
  const [range, setRange] = useState(false);
  const [firstInput, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [review, setReview] = useState(false);
  const [reference, setReference] = useState("");
  const step = confirmation ? 2 : review ? 1 : 0;
  const first = formatCheckNumber(firstInput);
  const end = range ? formatCheckNumber(last) : first;
  const validFirst = /^\d{6}$/.test(first);
  const validEnd = /^\d{6}$/.test(end);
  const reversed = validFirst && validEnd && end < first;
  const count = validFirst && validEnd && !reversed ? Number(end) - Number(first) + 1 : 0;
  const quantity = count === 1 ? "1 check" : `${count.toLocaleString("en-US")} checks`;
  const unavailable = isFetching || isError || !accounts.length;
  const selected = accounts.find((item) => item.accountNumber === account);
  const ready = !unavailable && !!selected && count > 0 && !isSubmitting && !authorizing && !confirmation;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    if (!review) {
      setReview(true);
      return;
    }
    try {
      const response = await createStopCheckBook({
        accountNumber: account,
        checkNumberFrom: first,
        checkNumberTo: end,
      }).unwrap();
      if (response.status === "AWAITING_AUTHORIZATION" && !response.authenticator) {
        showToast("error", {
          title: "Authorization required",
          message: "Check the request status in your history before trying again.",
        });
        onClose();
        return;
      }
      setReference(response.referenceId);
      onCreated(response.id, response.authenticator, response.status);
    } catch (error) {
      showToast("error", toToastError(error, "Couldn't submit stop check request"));
    }
  }

  const details = [
    ["Account", [account, selected?.ccy].filter(Boolean).join(" · ")],
    [count === 1 ? "Check number" : "Check range", count === 1 ? first : `${first} – ${end}`],
    ["Total", quantity],
  ];
  if (confirmation && reference) details.unshift(["Reference", reference]);

  const px = { xs: 2.5, sm: 4 };
  const firstLabel = range ? "First check number" : "Check number";
  return (
    <Dialog
      open={!authorizing}
      fullWidth
      maxWidth="sm"
      aria-labelledby="stop-check-title"
      onClose={isSubmitting ? undefined : onClose}
      slotProps={{ paper: { sx: { m: 1.5, width: "calc(100% - 24px)", maxHeight: "calc(100dvh - 24px)", borderRadius: "20px" } } }}
    >
      <Stack component="form" onSubmit={handleSubmit} sx={{ minHeight: 0 }}>
        <Stack spacing={2} sx={{ px, py: 2.5, "@media (max-height: 520px)": { py: 1, gap: 0.5 } }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{ display: "flex", p: 1, bgcolor: "#EAF2FC", color: "primary.main", borderRadius: "50%" }}>
              <Ban size={21} />
            </Box>
            <Typography id="stop-check-title" variant="h6" flex={1}>{title}</Typography>
            <IconButton aria-label="Close" onClick={onClose} disabled={isSubmitting}><X size={20} /></IconButton>
          </Stack>
          <BaseStep steps={["New", "Review", "Submit"]} activeStep={step} />
        </Stack>
        <DialogContent key={step} dividers sx={{ px, py: 3 }}>
          {step === 0 ? (
            <Stack spacing={2.5}>
              <BaseSelect
                isRequired required label="Account" placeholder="Select an account"
                value={selected ? account : ""}
                disabled={unavailable}
                onChange={(event) => setAccount(event.target.value)}
                slotProps={{ select: { inputProps: { "aria-label": "Account" } } }}
                error={isError}
                helperText={isFetching ? "Loading accounts…" : isError ? "Could not load accounts." : !accounts.length ? "No accounts available." : undefined}
                options={accounts.map(({ accountNumber, accountName, ccy }) => ({
                  value: accountNumber,
                  label: [accountNumber, ccy, accountName].filter(Boolean).join(" · "),
                }))}
              />
              {!isFetching && unavailable && (
                <Button type="button" onClick={() => refetch()} sx={{ alignSelf: "flex-start" }}>Reload accounts</Button>
              )}
              <ToggleButtonGroup
                exclusive fullWidth color="primary" aria-label="Checks to stop"
                value={range ? "range" : "single"}
                onChange={(_, value) => { if (value) setRange(value === "range"); }}
                sx={{ "& button": { gap: 1, textTransform: "none", fontWeight: 600, borderRadius: "12px", py: 1.5 } }}
              >
                <ToggleButton value="single"><FileText size={17} />Single check</ToggleButton>
                <ToggleButton value="range"><Files size={17} />Check range</ToggleButton>
              </ToggleButtonGroup>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <BaseInput
                  required isRequired label={firstLabel} placeholder="000001" value={firstInput}
                  onChange={(event) => setFirst(event.target.value)}
                  onBlur={() => setFirst(first)}
                  slotProps={{ htmlInput: { "aria-label": firstLabel, inputMode: "numeric", maxLength: 6 } }}
                  error={!!first && !validFirst}
                  helperText={first && !validFirst ? "Enter 1 to 6 digits." : undefined}
                />
                {range && (
                  <BaseInput
                    required isRequired label="Last check number" placeholder="000010" value={last}
                    onChange={(event) => setLast(event.target.value)}
                    onBlur={() => setLast(end)}
                    slotProps={{ htmlInput: { "aria-label": "Last check number", inputMode: "numeric", maxLength: 6 } }}
                    error={reversed || (!!last && !validEnd)}
                    helperText={reversed ? "Must be at least the first number." : last && !validEnd ? "Enter 1 to 6 digits." : undefined}
                  />
                )}
              </Stack>
              <Typography role="status" variant="body2" sx={{ p: 2, borderRadius: "12px", bgcolor: "#F1F6FC", color: "#214F80" }}>
                {count ? `You’re requesting a stop on ${quantity}.` : "Enter 1 to 6 digits. Leading zeros are added automatically."}
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={2}>
              <Stack direction="row" gap={1} alignItems="center" justifyContent="space-between" flexWrap="wrap" role="status">
                <Typography variant="h6">{confirmation ? "Request status" : "Review your request"}</Typography>
                {confirmation && status && <Chip color={statusColors[status]} label={status} />}
              </Stack>
              <Stack divider={<Divider />} sx={{ bgcolor: "#F7F9FC", borderRadius: "14px", px: 2 }}>
                {details.map(([label, value]) => (
                  <Stack key={label} direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={0.5} py={1.75}>
                    <Typography variant="body2" color="text.secondary">{label}</Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
                  </Stack>
                ))}
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {confirmation || "Verify the account and check numbers. If prompted, authorize the request on your linked phone."}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions disableSpacing sx={{ px, py: 2, gap: 1.5, "& button": { borderRadius: "12px", minHeight: 46 } }}>
          {confirmation ? (
            <BaseButton fullWidth type="button" title="Done" onClick={onClose} />
          ) : (
            <>
              <BaseButton fullWidth type="button" variant="outlined" title={review ? "Back" : "Cancel"}
                disabled={isSubmitting} onClick={review ? () => setReview(false) : onClose} />
              <BaseButton fullWidth variant="contained" title={review ? "Submit Request" : "Next"}
                type="submit" isLoading={isSubmitting} disabled={!ready} />
            </>
          )}
        </DialogActions>
      </Stack>
    </Dialog>
  );
}
