"use client";

import { useState, type FormEvent } from "react";
import { Box, Dialog, Divider, IconButton, Stack, Typography } from "@mui/material";
import { BookOpen, CheckCircle2, X } from "lucide-react";
import dayjs from "dayjs";

import BaseButton from "@core/components/BaseButton";
import BaseInput from "@core/form/BaseInput";
import BaseSelect from "@core/form/BaseSelect";
import BaseStep from "@core/components/BaseStep";
import { useListAccountsQuery } from "@/features/account";
import { useAppSelector } from "@/store/hooks";
import { padding, palette } from "@/theme/palette";
import type { CheckRequest } from "../other-services.types";

interface CheckbookDialogProps {
  title: string;
  onClose: () => void;
  onSave: (draft: CheckRequest) => void;
}

export default function CheckbookDialog({ title, onClose, onSave }: CheckbookDialogProps) {
  const { data, isFetching, isError } = useListAccountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const hideAmount = useAppSelector((state) => state.global.hideAmount);
  const accounts = data?.accounts ?? [];
  const [step, setStep] = useState(0);
  const [account, setAccount] = useState("");
  const [books, setBooks] = useState("");
  const [branch, setBranch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const validBooks = /^[1-3]$/.test(books);
  const digits = phone.replace(/[\s-]/g, "").replace(/^0/, "");
  const validPhone = /^[1-9]\d{7,8}$/.test(digits);
  const mobile = "+855 " + digits;
  const canContinue = !isFetching && !isError &&
    accounts.some((item) => item.accountNumber === account) &&
    validBooks && branch.trim() && name.trim() && validPhone;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 2) return onClose();
    if (!canContinue) return;
    if (step === 0) return setStep(1);
    onSave({
      id: crypto.randomUUID(),
      date: dayjs().format("DD MMM YYYY, hh:mm A"),
      account,
      quantity: Number(books),
      detail: branch.trim(),
      contact: { name: name.trim(), mobile },
      status: "Draft",
    });
    setStep(2);
  }

  const details = [
    ["Account", account],
    ["Number of books", books],
    ["Pickup branch", branch.trim()],
    ["Contact person", name.trim()],
    ["Mobile number", mobile],
  ];

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={onClose}
      aria-labelledby="checkbook-title"
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 4 },
            width: { xs: "calc(100% - 24px)", sm: "100%" },
            maxHeight: "calc(100dvh - 32px)",
            borderRadius: "20px",
          },
        },
      }}
    >
      <Stack component="form" onSubmit={handleSubmit} sx={{ minHeight: 0 }}>
        <Stack spacing={3} sx={{ px: padding.sm, pt: padding.sm, pb: 4 }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{ display: "flex", p: 1.25, bgcolor: palette.primary.light, color: palette.primary.main, borderRadius: 3 }}>
              <BookOpen size={22} />
            </Box>
            <Typography id="checkbook-title" variant="h6" sx={{ flex: 1 }}>{title}</Typography>
            <IconButton aria-label="Close" onClick={onClose}><X size={20} /></IconButton>
          </Stack>
          <BaseStep steps={["New", "Review", "Draft"]} activeStep={step} />
        </Stack>
        <Divider />
        <Stack spacing={2} sx={{ overflowY: "auto", p: padding.sm }}>
          {step === 0 ? (
            <>
              <BaseSelect
                isRequired
                required
                label="Account"
                placeholder="Select your account"
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                disabled={isFetching || isError || !accounts.length}
                error={isError}
                helperText={isFetching ? "Loading accounts..." : isError ? "Could not load accounts" : !accounts.length ? "No accounts available" : undefined}
                options={accounts.map((item) => ({
                  value: item.accountNumber,
                  label: (
                    <Stack sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {item.accountClassDescription || item.accountType} · {item.accountName}
                      </Typography>
                      <Typography variant="body2">
                        {item.accountNumber} · <strong>{hideAmount ? "••••" : item.availableBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })} {item.ccy}</strong>
                      </Typography>
                    </Stack>
                  ),
                }))}
              />
              <BaseInput
                isRequired required label="Number of books" placeholder="Enter 1 to 3" value={books}
                onChange={(event) => setBooks(event.target.value)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
                error={Boolean(books) && !validBooks}
                helperText={books && !validBooks ? "Enter a whole number from 1 to 3." : "You can request up to 3 books at a time."}
              />
              <BaseInput
                isRequired required label="Pickup branch" placeholder="Enter pickup branch"
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
              />
              <BaseInput
                isRequired required label="Contact person name" placeholder="Enter full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <BaseInput
                isRequired required type="tel" label="Mobile number" placeholder="Enter mobile number"
                value={phone} onChange={(event) => setPhone(event.target.value)}
                prefix="+855"
                error={Boolean(phone) && !validPhone}
                helperText={phone && !validPhone ? "Enter 8 or 9 digits after +855." : undefined}
              />
            </>
          ) : (
            <>
              <Stack spacing={1} aria-live="polite">
                {step === 2 && <CheckCircle2 size={36} color={palette.secondary[500]} />}
                <Typography variant="h6">{step === 1 ? "Review your request" : "Draft added"}</Typography>
                <Typography variant="body2" color="text.secondary">
                  This draft stays on this page only. Nothing is sent to the bank.
                </Typography>
              </Stack>
              <Stack divider={<Divider />} sx={{ borderRadius: "14px", bgcolor: palette.slate[50], px: 2 }}>
                {details.map(([label, value]) => (
                  <Stack key={label} spacing={0.5} py={1.5}>
                    <Typography variant="caption" color="text.secondary">{label}</Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
                  </Stack>
                ))}
              </Stack>
            </>
          )}
        </Stack>
        <Divider />
        <Stack direction="row" spacing={2} sx={{ px: padding.sm, pt: 4, pb: padding.sm, "& .MuiButton-root": { height: 46, borderRadius: "12px" } }}>
          {step !== 2 && (
            <BaseButton
              fullWidth variant="outlined" type="button"
              title={step === 0 ? "Cancel" : "Back"}
              onClick={step === 0 ? onClose : () => setStep(0)}
            />
          )}
          <BaseButton
            fullWidth variant="contained" type="submit"
            disabled={step !== 2 && !canContinue}
            title={["Next", "Add draft", "Done"][step]}
          />
        </Stack>
      </Stack>
    </Dialog>
  );
}
