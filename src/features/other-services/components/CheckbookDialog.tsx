"use client";

import { useState, type FormEvent } from "react";
import { Box, Button, Dialog, Divider, IconButton, Stack, Typography } from "@mui/material";
import { BookOpen, X } from "lucide-react";

import { showToast } from "@core/components/AppToast";
import BaseButton from "@core/components/BaseButton";
import BaseInput from "@core/form/BaseInput";
import BaseSelect from "@core/form/BaseSelect";
import BaseStep from "@core/components/BaseStep";
import { useListAccountsQuery } from "@/features/account";
import type { AuthenticatorRequest } from "@/features/authenticator";
import { useAppSelector } from "@/store/hooks";
import { padding, palette } from "@/theme/palette";
import { toToastError } from "@/utils/api-error";
import { nationalPhone, PHONE_DIAL_CODE, toIntlPhone } from "@/utils/phone";
import { selectPickup } from "../branch-options";
import { useCreateCheckBookMutation, useGetPickupBranchCodeQuery, useListBranchesQuery } from "../other-services.api";

interface CheckbookDialogProps {
  confirmation: string;
  authorizing: boolean;
  title: string;
  onClose: () => void;
  onCreated: (id: string, authenticator?: AuthenticatorRequest | null) => void;
}

export default function CheckbookDialog({
  title, onClose, onCreated, confirmation, authorizing,
}: CheckbookDialogProps) {
  const { data, isFetching, isError } = useListAccountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const {
    data: branches = [],
    isSuccess: branchesLoaded,
    isFetching: branchesLoading,
    isError: branchesError,
    refetch: reloadBranches,
  } = useListBranchesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [createCheckBook, { isLoading: isSubmitting }] = useCreateCheckBookMutation();

  const hideAmount = useAppSelector((state) => state.global.hideAmount);
  const accounts = data?.accounts ?? [];
  const [editingStep, setStep] = useState(0);
  const [reference, setReference] = useState("");
  const step = confirmation ? 2 : editingStep;
  const [chosenAccount, setAccount] = useState("");
  const account = chosenAccount || accounts[0]?.accountNumber || "";
  const [books, setBooks] = useState("");
  const [branch, setBranch] = useState("");
  const [branchId, setBranchId] = useState<string>();
  const {
    currentData: accountCode,
    isFetching: findingBranch,
    refetch: reloadAccountBranch,
  } = useGetPickupBranchCodeQuery(account, {
    skip: !account || branches.length === 1,
    refetchOnMountOrArgChange: true,
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const validBooks = /^[1-3]$/.test(books);
  const digits = nationalPhone(phone);
  const validPhone = /^(?:\+855)?[\d\s-]+$/.test(phone.trim()) && /^[1-9]\d{7,8}$/.test(digits);
  const mobile = `${PHONE_DIAL_CODE} ${digits}`;

  const manual = process.env.NODE_ENV === "development" && branchesLoaded && !branches.length;
  const selectedBranch = selectPickup(branches, branch, accountCode);
  const enteredId = branchId ?? accountCode ?? "";
  const pickup = manual ? enteredId.trim() : selectedBranch?.value;

  const canContinue = Boolean(
    !isFetching &&
      !isError &&
      accounts.some((item) => item.accountNumber === account) &&
      validBooks &&
      !branchesLoading &&
      !findingBranch &&
      !branchesError &&
      pickup &&
      name.trim() &&
      validPhone,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue || isSubmitting || authorizing || confirmation) return;
    if (step === 0) {
      setAccount(account);
      setStep(1);
      return;
    }

    if (!pickup) return;
    try {
      const response = await createCheckBook({
        accountNumber: account,
        numberOfBooks: Number(books),
        branchPickUp: pickup,
        contactPersonName: name.trim(),
        mobileNumber: toIntlPhone(phone),
      }).unwrap();
      if (response.checkBookStatus === "AWAITING_AUTHORIZATION" && !response.authenticator) {
        showToast("error", {
          title: "Authorization required",
          message: "The bank did not return a QR code. Check request history before trying again.",
        });
        onClose();
        return;
      }
      setReference(response.referenceId);
      onCreated(response.id, response.authenticator);
    } catch (error) {
      showToast("error", toToastError(error, "Couldn't submit checkbook request"));
    }
  }

  const details = [
    ["Account", account],
    ["Number of books", books],
    ["Pickup branch", manual ? `${branchId === undefined ? "Account branch code" : "Branch ID"}: ${pickup}` : selectedBranch?.label ?? ""],
    ["Contact person", name.trim()],
    ["Mobile number", mobile],
  ];

  return (
    <Dialog
      open={!authorizing}
      keepMounted
      fullWidth
      maxWidth="sm"
      onClose={isSubmitting ? undefined : onClose}
      aria-labelledby="checkbook-title"
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 4 },
            width: { xs: "calc(100% - 24px)", sm: "100%" },
            maxHeight: "calc(100dvh - 32px)",
            overflowY: "hidden",
            "@media (max-height: 600px)": { overflowY: "auto", my: 1 },
            borderRadius: "20px",
          },
        },
      }}
    >
      <Stack component="form" onSubmit={handleSubmit} sx={{ minHeight: 0, "@media (max-height: 600px)": { flexShrink: 0 } }}>
        <Stack spacing={3} sx={{ px: padding.sm, pt: padding.sm, pb: 4 }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                display: "flex",
                p: 1.25,
                bgcolor: palette.primary.light,
                color: palette.primary.main,
                borderRadius: 3,
              }}
            >
              <BookOpen size={22} />
            </Box>
            <Typography id="checkbook-title" variant="h6" sx={{ flex: 1 }}>
              {title}
            </Typography>
            <IconButton aria-label="Close" disabled={isSubmitting} onClick={onClose}>
              <X size={20} />
            </IconButton>
          </Stack>
          <BaseStep steps={["New", "Review", "Submit"]} activeStep={step} />
        </Stack>
        <Divider />
        <Stack key={step} spacing={2} sx={{ overflowY: "auto", p: padding.sm, "@media (max-height: 600px)": { overflowY: "visible", py: 2 } }}>
          {step === 0 ? (
            <>
              <BaseSelect
                isRequired
                required
                label="Account"
                placeholder="Select your account"
                value={account}
                onChange={(event) => {
                  setAccount(event.target.value);
                  setBranch("");
                  setBranchId(undefined);
                }}
                disabled={isFetching || isError || !accounts.length}
                error={isError}
                helperText={
                  isFetching
                    ? "Loading accounts..."
                    : isError
                      ? "Could not load accounts"
                      : !accounts.length
                        ? "No accounts available"
                        : undefined
                }
                options={accounts.map((item) => ({
                  value: item.accountNumber,
                  label: (
                    <Stack sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {item.accountClassDescription || item.accountType} · {item.accountName}
                      </Typography>
                      <Typography variant="body2">
                        {item.accountNumber} ·{" "}
                        <strong>
                          {hideAmount
                            ? "••••"
                            : item.availableBalance.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                              })}{" "}
                          {item.ccy}
                        </strong>
                      </Typography>
                    </Stack>
                  ),
                }))}
              />
              <BaseInput
                isRequired
                required
                label="Number of books"
                placeholder="Enter 1 to 3"
                value={books}
                onChange={(event) => setBooks(event.target.value)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
                error={Boolean(books) && !validBooks}
                helperText={
                  books && !validBooks
                    ? "Enter a whole number from 1 to 3."
                    : "You can request up to 3 books at a time."
                }
              />
              {manual ? (
                <BaseInput
                  required
                  isRequired
                  label="Pickup branch"
                  placeholder={findingBranch ? "Looking up account branch..." : "Enter pickup branch ID"}
                  helperText={
                    !account ? "Select an account to look up its branch."
                      : findingBranch ? "Looking up account branch..."
                      : accountCode && branchId === undefined
                        ? "Filled from the account branch code. Verify the pickup ID before submitting."
                        : "No branches returned. Use the ID provided by the bank."
                  }
                  value={enteredId}
                  onChange={(event) => setBranchId(event.target.value)}
                />
              ) : (
                <BaseSelect
                  isRequired
                  required
                  label="Pickup branch"
                  placeholder="Select pickup branch"
                  value={selectedBranch?.value ?? ""}
                  onChange={(event) => setBranch(event.target.value)}
                  disabled={branchesLoading || branchesError || !branches.length}
                  error={branchesError}
                  helperText={branchesLoading ? "Loading branches..." : branchesError ? "Could not load branches" : !branches.length ? "No branches available" : undefined}
                  options={branches}
                />
              )}
              {!branchesLoading && (branchesError || !branches.length) && (
                <Button
                  type="button"
                  disabled={findingBranch}
                  onClick={() => {
                    void reloadBranches();
                    if (account && branches.length !== 1) void reloadAccountBranch();
                  }}
                  sx={{ alignSelf: "flex-start" }}
                >
                  Reload branches
                </Button>
              )}
              <BaseInput
                isRequired
                required
                label="Contact person name"
                placeholder="Enter full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <BaseInput
                isRequired
                required
                type="tel"
                label="Mobile number"
                placeholder="Enter mobile number"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                prefix={PHONE_DIAL_CODE}
                error={Boolean(phone) && !validPhone}
                helperText={phone && !validPhone ? "Enter 8 or 9 digits after +855." : undefined}
              />
            </>
          ) : (
            <>
              <Stack spacing={1} aria-live="polite">
                <Typography variant="h6">
                  {confirmation ? "Checkbook request submitted" : "Review your request"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {confirmation || "Confirm these details. If prompted, authorize the request on your linked phone."}
                </Typography>
                {confirmation && reference && (
                  <Typography variant="body2">Reference: {reference}</Typography>
                )}
              </Stack>
              <Stack divider={<Divider />} sx={{ borderRadius: "14px", bgcolor: palette.slate[50], px: 2 }}>
                {details.map(([label, value]) => (
                  <Stack key={label} spacing={0.5} py={1.5}>
                    <Typography variant="caption" color="text.secondary">
                      {label}
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ overflowWrap: "anywhere" }}>
                      {value}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </>
          )}
        </Stack>
        <Divider />
        <Stack
          direction="row"
          spacing={2}
          sx={{
            px: padding.sm,
            pt: 4,
            pb: padding.sm,
            "& .MuiButton-root": { height: 46, borderRadius: "12px" },
          }}
        >
          {confirmation ? (
            <BaseButton fullWidth type="button" variant="contained" title="Done" onClick={onClose} />
          ) : (
            <>
              <BaseButton
                fullWidth
                variant="outlined"
                type="button"
                disabled={isSubmitting}
                title={step === 0 ? "Cancel" : "Back"}
                onClick={step === 0 ? onClose : () => setStep(0)}
              />
              <BaseButton
                fullWidth
                variant="contained"
                type="submit"
                loading={isSubmitting}
                disabled={!canContinue || isSubmitting}
                title={step === 0 ? "Next" : "Submit Request"}
              />
            </>
          )}
        </Stack>
      </Stack>
    </Dialog>
  );
}
