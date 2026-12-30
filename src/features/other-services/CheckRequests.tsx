"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";


import BaseButton from "@core/components/BaseButton";
import { CLIENT_PERMISSIONS, useCan } from "@/features/auth";
import { AuthenticatorDialog, type AuthenticatorRequest } from "@/features/authenticator";
import { toToastError } from "@/utils/api-error";
import {
  useListCheckBooksQuery,
  useListStopCheckBooksQuery,
  useRenewCheckBookAuthenticatorMutation,
  useRenewStopCheckBookAuthenticatorMutation,
} from "./other-services.api";
import CheckbookDialog from "./components/CheckbookDialog";
import CheckRequestDialog from "./components/CheckRequestDialog";
import CheckRequestsTable from "./components/CheckRequestsTable";
import type {
  CheckBookBackendStatus,
  CheckRequest,
  CheckRequestStatusLabel,
  CheckService,
} from "./other-services.types";

const STATUS_LABELS: Record<CheckBookBackendStatus, CheckRequestStatusLabel> = {
  AWAITING_AUTHORIZATION: "Awaiting phone authorization",
  SUBMITTED: "Submitted",
  PENDING: "Pending back-office approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  READY_PICK_UP: "Ready Pick Up",
};

function requestStatusLabel(value?: string | null): CheckRequestStatusLabel | undefined {
  const key = value?.trim().toUpperCase();
  return key && Object.hasOwn(STATUS_LABELS, key)
    ? STATUS_LABELS[key as CheckBookBackendStatus]
    : undefined;
}

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("DD MMM YYYY, hh:mm A") : value;
}

interface PendingAuth {
  entityId: string;
  authenticator: AuthenticatorRequest;
}

export default function CheckRequests({ service }: { service: CheckService }) {
  const t = useTranslations("nav");
  const isStop = service === "stop";
  const title = t(isStop ? "stopCheckRequest" : "checkbookRequest");

  const canView = useCan(CLIENT_PERMISSIONS.CHECKBOOK.VIEW);
  const canSubmit = useCan(
    isStop ? CLIENT_PERMISSIONS.CHECKBOOK.CANCEL : CLIENT_PERMISSIONS.CHECKBOOK.CREATE,
  );

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<CheckRequestStatusLabel>();
  const [confirmation, setConfirmation] = useState("");
  const [pendingAuth, setPendingAuth] = useState<PendingAuth | null>(null);

  const checkBooksQuery = useListCheckBooksQuery(undefined, {
    skip: !canView || isStop,
    refetchOnMountOrArgChange: true,
  });
  const stopCheckBooksQuery = useListStopCheckBooksQuery(undefined, {
    skip: !canView || !isStop,
    refetchOnMountOrArgChange: true,
  });

  const [renewCheckBookAuth] = useRenewCheckBookAuthenticatorMutation();
  const [renewStopCheckBookAuth] = useRenewStopCheckBookAuthenticatorMutation();

  const activeQuery = isStop ? stopCheckBooksQuery : checkBooksQuery;

  const entries = useMemo<CheckRequest[]>(() => {
    if (isStop) {
      const rows = stopCheckBooksQuery.data?.content ?? [];
      return rows.map((row) => {
        const fromNum = Number(row.checkNumberFrom);
        const toNum = Number(row.checkNumberTo);
        const qty =
          Number.isFinite(fromNum) && Number.isFinite(toNum) && toNum >= fromNum
            ? toNum - fromNum + 1
            : 1;
        return {
          id: row.id,
          reference: row.referenceId,
          date: formatDate(row.createdAt),
          account: row.accountNumber,
          detail:
            row.checkNumberTo && row.checkNumberTo !== row.checkNumberFrom
              ? `${row.checkNumberFrom} – ${row.checkNumberTo}`
              : row.checkNumberFrom,
          quantity: qty,
          status: requestStatusLabel(row.status),
        };
      });
    }

    const rows = checkBooksQuery.data?.content ?? [];
    return rows.map((row) => ({
      id: row.id,
      reference: row.referenceId,
      date: formatDate(row.createdAt),
      account: row.accountNumber,
      detail: row.branchPickUp,
      quantity: row.numberOfBooks,
      status: requestStatusLabel(row.checkBookStatus),
    }));
  }, [isStop, checkBooksQuery.data, stopCheckBooksQuery.data]);

  const handleCreated = (
    entityId: string,
    authenticator?: AuthenticatorRequest | null,
    requestStatus?: CheckBookBackendStatus,
  ) => {
    if (authenticator) {
      setPendingAuth({ entityId, authenticator });
    } else {
      void activeQuery.refetch();
      setStatus(requestStatusLabel(requestStatus));
      setConfirmation("Your request has been recorded.");
    }
  };

  const handleRenew = async (): Promise<AuthenticatorRequest> => {
    if (!pendingAuth) {
      throw new Error("No pending request to renew");
    }
    const res = isStop
      ? await renewStopCheckBookAuth(pendingAuth.entityId).unwrap()
      : await renewCheckBookAuth(pendingAuth.entityId).unwrap();
    if (!res.authenticator) {
      throw new Error("Could not issue a new authorization challenge");
    }
    setPendingAuth({ entityId: pendingAuth.entityId, authenticator: res.authenticator });
    return res.authenticator;
  };

  if (!canView) {
    return (
      <Alert severity="error" variant="outlined">
        You do not have permission to view checkbook requests.
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
        <Typography variant="h5" component="h1">{title}</Typography>
        {canSubmit && (
          <BaseButton
            title="New Request"
            variant="contained"
            startIcon={<Plus size={16} />}
            onClick={() => {
              setStatus(undefined);
              setConfirmation("");
              setOpen(true);
            }}
            sx={{ borderRadius: "10px" }}
          />
        )}
      </Stack>

      {activeQuery.isError && (
        <Alert
          severity="error"
          variant="outlined"
          action={
            <Button size="small" onClick={() => void activeQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {toToastError(activeQuery.error, "Could not load requests").message}
        </Alert>
      )}

      <CheckRequestsTable
        service={service}
        entries={entries}
        loading={activeQuery.isLoading || activeQuery.isFetching}
      />

      {open && service === "checkbook" && (
        <CheckbookDialog
          title={title}
          confirmation={confirmation}
          authorizing={Boolean(pendingAuth)}
          onClose={() => setOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {open && service === "stop" && (
        <CheckRequestDialog
          title={title}
          status={status}
          confirmation={confirmation}
          authorizing={Boolean(pendingAuth)}
          onClose={() => setOpen(false)}
          onCreated={handleCreated}
        />
      )}

      <AuthenticatorDialog
        key={pendingAuth?.authenticator.requestId ?? "idle"}
        open={Boolean(pendingAuth)}
        authenticator={pendingAuth?.authenticator ?? null}
        subject={isStop ? "stop check request" : "checkbook request"}
        waitForConsumption
        onRenew={handleRenew}
        onConsumed={async (_requestId, result) => {
          if (isStop) {
            const id = pendingAuth?.entityId;
            const response = await stopCheckBooksQuery.refetch();
            const record = !response.error && id
              ? response.data?.content.find((row) => row.id === id)
              : undefined;
            // Phone authorization can finish before the history endpoint catches up.
            const historyStatus = record?.status === "AWAITING_AUTHORIZATION" ? undefined : record?.status;
            const next = requestStatusLabel(historyStatus ?? result?.status);
            if (next === "Awaiting phone authorization") {
              throw new Error("The bank has not confirmed phone authorization yet.");
            }
            if (!next || (result?.outcome === "FAILED" && next !== "Rejected")) {
              throw new Error(result?.message || "Status unavailable. Check your request history.");
            }
            setStatus(next);
            setConfirmation(result?.message || "You can track this request in your request history.");
          } else {
            if (result?.outcome !== "SUCCEEDED" || !result.status ||
                result.status === "AWAITING_AUTHORIZATION" || result.status === "REJECTED") {
              throw new Error(result?.message || "The bank has not confirmed this checkbook request.");
            }
            void checkBooksQuery.refetch();
            setConfirmation(result.message || "Your request has been authorized and submitted for processing.");
          }
          setPendingAuth(null);
        }}
        onClose={(spent) => {
          setPendingAuth(null);
          setOpen(false);
          if (spent) {
            void activeQuery.refetch();
          }
        }}
      />
    </Stack>
  );
}
