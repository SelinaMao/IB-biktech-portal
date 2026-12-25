"use client";

import { useState } from "react";
import { Stack, Typography } from "@mui/material";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import BaseButton from "@core/components/BaseButton";
import CheckbookDialog from "./components/CheckbookDialog";
import CheckRequestDialog from "./components/CheckRequestDialog";
import CheckRequestsTable from "./components/CheckRequestsTable";
import type { CheckRequest, CheckService } from "./other-services.types";

export default function CheckRequests({ service }: { service: CheckService }) {
  const t = useTranslations("nav");
  const title = t(service === "stop" ? "stopCheckRequest" : "checkbookRequest");
  const [open, setOpen] = useState(false);
  const [drafts, setDrafts] = useState<CheckRequest[]>([]);

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
        <Typography variant="h5" component="h1">{title}</Typography>
        <BaseButton
          title="New Request"
          variant="contained"
          startIcon={<Plus size={16} />}
          onClick={() => setOpen(true)}
          sx={{ borderRadius: "10px" }}
        />
      </Stack>
      <CheckRequestsTable service={service} entries={drafts} />
      {open && service === "checkbook" && (
        <CheckbookDialog
          title={title}
          onClose={() => setOpen(false)}
          onSave={(draft) => setDrafts((previous) => [draft, ...previous])}
        />
      )}
      {open && service === "stop" && (
        <CheckRequestDialog
          title={title}
          onClose={() => setOpen(false)}
          onSave={(draft) => {
            setDrafts((previous) => [draft, ...previous]);
            setOpen(false);
          }}
        />
      )}
    </Stack>
  );
}
