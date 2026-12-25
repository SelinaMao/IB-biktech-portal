"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { showToast } from "@core/components/AppToast";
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
  AWAITING_AUTHORIZATION: "Pending",
  SUBMITTED: "Submitted",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  READY_PICK_UP: "Ready Pick Up",
};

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
          status: STATUS_LABELS[row.status] ?? "Pending",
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
      status: STATUS_LABELS[row.checkBookStatus] ?? "Pending",
    }));
  }, [isStop, checkBooksQuery.data, stopCheckBooksQuery.data]);

  const handleCreated = (entityId: string, authenticator?: AuthenticatorRequest | null) => {
    setOpen(false);
    if (authenticator) {
      setPendingAuth({ entityId, authenticator });
    } else {
      void activeQuery.refetch();
      showToast("success", {
        title: isStop ? "Stop check request submitted" : "Checkbook request submitted",
        message: "Your request has been recorded.",
      });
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
            onClick={() => setOpen(true)}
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
          onClose={() => setOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {open && service === "stop" && (
        <CheckRequestDialog
          title={title}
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
          setPendingAuth(null);
          await activeQuery.refetch();
          if (result?.outcome === "FAILED") {
            showToast("error", {
              title: isStop ? "Stop check request failed" : "Checkbook request failed",
              message: result.message || "The request could not be completed.",
            });
          } else {
            showToast("success", {
              title: isStop ? "Stop check request submitted" : "Checkbook request submitted",
              message:
                result?.message ||
                "Your request has been authorized and submitted for processing.",
            });
          }
        }}
        onClose={(spent) => {
          setPendingAuth(null);
          if (spent) {
            void activeQuery.refetch();
          }
        }}
      />
    </Stack>
  );
}
