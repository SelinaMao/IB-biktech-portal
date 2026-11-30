"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ArrowUpDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useDebounce } from "@core/hooks/use-debounce";
import { CLIENT_PERMISSIONS, useCan } from "@/features/auth";
import { useListUsersQuery } from "@/features/user";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import BaseButton from "@core/components/BaseButton";
import { BaseInput } from "@core/form";
import { palette } from "@/theme/palette";

import {
  DeleteRoleDialog,
  RolesTable,
  RoleForm,
  RoleDetailForm,
  rbacApi,
  useListOrgChangesQuery,
  useListRolesQuery,
  type OrgChange,
  type Role,
} from "@/features/rbac";

const PAGE_SIZE = 5;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PENDING_CHANGE_STATUSES = new Set([
  "WAITING_FOR_APPROVE",
  "AWAITING_APPROVAL",
  "AWAITING_AUTHORIZATION",
  "PENDING",
  "PENDING_APPROVAL",
]);

function extractPendingRole(change: OrgChange): Role | null {
  const status = change.status?.toUpperCase() ?? "";
  if (status && !PENDING_CHANGE_STATUSES.has(status)) return null;

  const kind = (change.type ?? change.action ?? "").toUpperCase();
  const isRoleCreate =
    (kind.includes("ROLE") && kind.includes("CREATE")) ||
    (!kind && Array.isArray(change.payload?.permissionCodes));
  if (!isRoleCreate) return null;

  const source = (change.role ?? change.payload ?? change.data ?? change) as Record<
    string,
    unknown
  >;
  const name = typeof source.name === "string" ? source.name.trim() : "";
  if (!name) return null;

  const description = typeof source.description === "string" ? source.description.trim() : "";
  const permissionCodes = Array.isArray(source.permissionCodes)
    ? source.permissionCodes.filter((c): c is string => typeof c === "string")
    : Array.isArray(change.permissionCodes)
      ? change.permissionCodes
      : [];

  return {
    id: change.changeId || change.id || `pending-${name.toLowerCase()}`,
    name,
    description,
    channel: "CORPORATE",
    isSystem: false,
    isApprover: permissionCodes.some((c) => c.endsWith(":APPROVE")),
    allowSelfApproval: Boolean(source.allowSelfApproval),
    permissionCodes,
    approvalAuthorities: [],
    status: "WAITING_FOR_APPROVE",
  };
}

export default function RolesPage() {
  const canView = useCan(CLIENT_PERMISSIONS.ROLE.VIEW);
  const canCreate = useCan(CLIENT_PERMISSIONS.ROLE.CREATE);
  const canEdit = useCan(CLIENT_PERMISSIONS.ROLE.UPDATE);
  const canDelete = useCan(CLIENT_PERMISSIONS.ROLE.DELETE);
  const canViewUsers = useCan(CLIENT_PERMISSIONS.USER.VIEW);
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector((state) => state.auth.user);
  const [fallbackPermissionsById, setFallbackPermissionsById] = useState<Record<string, string[]>>({});
  const fetchedRoleIdsRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [page, setPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [sortAsc, setSortAsc] = useState<boolean | null>(null);
  const search = useDebounce(searchInput, 400);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(0);
  };

  const handleToggleSort = () => {
    setSortAsc((prev) => (prev === null ? true : prev ? false : null));
    setPage(0);
  };

  // Real backend query with search argument
  const { data, isLoading, isFetching } = useListRolesQuery(
    { search: search || undefined },
    { skip: !canView },
  );

  const { data: orgChangesData } = useListOrgChangesQuery(undefined, {
    skip: !canView,
  });

  // `org/roles` may omit default/system roles (e.g. Corporate super admin) when no custom roles
  // exist yet. Gather them from the organization's users and the active session so they appear.
  const { data: usersData } = useListUsersQuery(
    { page: 0, size: 200 },
    { skip: !canView || !canViewUsers },
  );

  const matches = useMemo(() => {
    const apiRoles = data ?? [];
    const seenIds = new Set(apiRoles.map((r) => r.id).filter(Boolean));
    const seenNames = new Set(apiRoles.map((r) => r.name.trim().toLowerCase()));

    const fallbackRoles: Role[] = [];
    const sessionRoles = sessionUser?.roles ?? [];
    const sessionPermissions =
      sessionRoles.length === 1 ? (sessionUser?.permissions ?? []) : [];

    const matchesSessionRole = (id?: string | null, name?: string) =>
      sessionRoles.some(
        (sr) =>
          (id && sr.id && sr.id === id) ||
          (name && sr.name.trim().toLowerCase() === name.trim().toLowerCase()),
      );

    const loggedInRoleKeys = new Set<string>();
    for (const entry of usersData?.content ?? []) {
      if (!entry.user?.lastLogin) continue;
      for (const r of entry.user.roles ?? []) {
        if (r.id) loggedInRoleKeys.add(r.id);
        if (r.name) loggedInRoleKeys.add(r.name.trim().toLowerCase());
      }
    }

    for (const entry of usersData?.content ?? []) {
      for (const r of entry.user?.roles ?? []) {
        const id = r.id || r.name;
        const nameKey = r.name.trim().toLowerCase();
        if (!id || !nameKey || seenIds.has(id) || seenNames.has(nameKey)) continue;
        seenIds.add(id);
        seenNames.add(nameKey);

        const isSessionRole = matchesSessionRole(r.id, r.name);
        const hasLoggedInUser =
          (r.id && loggedInRoleKeys.has(r.id)) || loggedInRoleKeys.has(nameKey);
        const baseCodes = isSessionRole ? sessionPermissions : [];
        const permissionCodes =
          baseCodes.length > 0 ? baseCodes : (fallbackPermissionsById[id] ?? []);
        fallbackRoles.push({
          id,
          name: r.name,
          description: r.description || "Default system role",
          channel: "CORPORATE",
          isSystem: r.isSystem ?? true,
          isApprover: permissionCodes.some((c) => c.endsWith(":APPROVE")),
          allowSelfApproval: false,
          permissionCodes,
          approvalAuthorities: [],
          status:
            isSessionRole || hasLoggedInUser || permissionCodes.length > 0
              ? "APPROVED"
              : "NOT_APPROVED",
        });
      }
    }

    for (const r of sessionRoles) {
      const name = r.name || r.code;
      const id = r.id || r.code || name;
      const nameKey = name.trim().toLowerCase();
      if (!id || !nameKey || seenIds.has(id) || seenNames.has(nameKey)) continue;
      seenIds.add(id);
      seenNames.add(nameKey);

      const permissionCodes =
        sessionPermissions.length > 0 ? sessionPermissions : (fallbackPermissionsById[id] ?? []);
      fallbackRoles.push({
        id,
        name,
        code: r.code,
        description: "Default system role",
        channel: "CORPORATE",
        isSystem: true,
        isApprover: permissionCodes.some((c) => c.endsWith(":APPROVE")),
        allowSelfApproval: false,
        permissionCodes,
        approvalAuthorities: [],
        status: "APPROVED",
      });
    }

    const pendingRoles: Role[] = [];
    for (const change of orgChangesData ?? []) {
      const pending = extractPendingRole(change);
      if (!pending) continue;
      const nameKey = pending.name.trim().toLowerCase();
      if (seenIds.has(pending.id) || seenNames.has(nameKey)) continue;
      seenIds.add(pending.id);
      seenNames.add(nameKey);
      pendingRoles.push(pending);
    }

    const needle = search.trim().toLowerCase();
    const filterBySearch = (rolesList: Role[]) =>
      needle
        ? rolesList.filter(
            (r) =>
              r.name.toLowerCase().includes(needle) ||
              r.description.toLowerCase().includes(needle),
          )
        : rolesList;

    const list = [...apiRoles, ...filterBySearch(pendingRoles), ...filterBySearch(fallbackRoles)];
    if (sortAsc === null) return list;
    return [...list].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name);
      return sortAsc ? cmp : -cmp;
    });
  }, [data, orgChangesData, usersData?.content, sessionUser, fallbackPermissionsById, search, sortAsc]);

  useEffect(() => {
    const missingIds = matches
      .filter((r) => r.isSystem && r.permissionCodes.length === 0 && UUID_RE.test(r.id))
      .map((r) => r.id)
      .filter((id) => !fetchedRoleIdsRef.current.has(id));

    if (missingIds.length === 0) return;

    for (const id of missingIds) {
      fetchedRoleIdsRef.current.add(id);
      (async () => {
        try {
          const detail = await dispatch(
            rbacApi.endpoints.getRoleDetail.initiate(id),
          ).unwrap();
          if (mountedRef.current && detail?.permissionCodes?.length) {
            setFallbackPermissionsById((prev) => ({
              ...prev,
              [id]: detail.permissionCodes,
            }));
            return;
          }
        } catch {
          // Fallback to roleGrid below if getRoleDetail is unavailable.
        }

        try {
          const grid = await dispatch(rbacApi.endpoints.roleGrid.initiate(id)).unwrap();
          const grantedCodes = (grid?.functions ?? [])
            .flatMap((fn) => fn.verbs ?? [])
            .filter((v) => v.granted && v.permissionCode)
            .map((v) => v.permissionCode as string);
          if (mountedRef.current && grantedCodes.length > 0) {
            setFallbackPermissionsById((prev) => ({
              ...prev,
              [id]: grantedCodes,
            }));
          }
        } catch {
          // Allow retry on next render if the request failed transiently.
          fetchedRoleIdsRef.current.delete(id);
        }
      })();
    }
  }, [matches, dispatch]);

  const roles = useMemo(
    () => matches.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE),
    [matches, page],
  );

  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Role | null>(null);
  const [detailTarget, setDetailTarget] = useState<Role | null>(null);

  const openCreate = () => setCreateOpen(true);
  const openEdit = (role: Role) => setEditTarget(role);
  const closeWizard = () => {
    setCreateOpen(false);
    setEditTarget(null);
  };

  if (!canView) {
    return <Alert severity="error">You do not have permission to view roles.</Alert>;
  }

  if ((canCreate && createOpen) || (canEdit && Boolean(editTarget))) {
    return (
      <RoleForm
        key={editTarget?.id ?? "new-role"}
        role={editTarget}
        onCancel={closeWizard}
        onSuccess={closeWizard}
      />
    );
  }

  return (
    <>
      <Card
        sx={{
          bgcolor: palette.white,
          borderRadius: "16px",
          border: `1px solid ${palette.slate[200]}`,
          p: { xs: 2.5, sm: 3, md: 3.5 },
          boxShadow: "none",
        }}
      >
        {/* Top Header: Title & New Role Button */}
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3,
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              fontSize: { xs: "20px", sm: "22px" },
              color: "#0F172A",
              lineHeight: 1.3,
            }}
          >
            Role &amp; Permission
          </Typography>

          {canCreate && (
            <BaseButton
              title="New Role"
              variant="contained"
              startIcon={<AddRoundedIcon sx={{ fontSize: 20 }} />}
              onClick={openCreate}
              sx={{
                bgcolor: "#1B5299",
                color: "#FFFFFF",
                borderRadius: "10px",
                height: 40,
                px: 2.5,
                fontSize: "14px",
                fontWeight: 600,
                textTransform: "none",
                boxShadow: "none",
                "&:hover": {
                  bgcolor: "#15427C",
                  boxShadow: "none",
                },
              }}
            />
          )}
        </Stack>

        {/* Filter and Action Bar: Search & Sort Button */}
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            mb: 3,
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <BaseInput
            placeholder="Search"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            size="small"
            fullWidth={false}
            sx={{
              width: { xs: "100%", sm: 260 },
              "& .MuiOutlinedInput-root": {
                height: 40,
                borderRadius: "10px",
                bgcolor: palette.white,
                fontSize: "14px",
                "& fieldset": {
                  borderColor: palette.slate[200],
                },
                "&:hover fieldset": {
                  borderColor: palette.slate[300],
                },
                "&.Mui-focused fieldset": {
                  borderColor: "#1B5299",
                },
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start" sx={{ color: palette.slate[400], ml: 0.5 }}>
                    <SearchRoundedIcon sx={{ fontSize: 20 }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            variant="outlined"
            onClick={handleToggleSort}
            endIcon={<ArrowUpDown size={15} />}
            sx={{
              height: 40,
              px: 2,
              borderRadius: "10px",
              borderColor: palette.slate[200],
              color: palette.slate[700],
              bgcolor: palette.white,
              textTransform: "none",
              fontSize: "14px",
              fontWeight: 500,
              "&:hover": {
                borderColor: palette.slate[300],
                bgcolor: palette.slate[50],
              },
            }}
          >
            Sort
          </Button>
        </Stack>

        {/* Roles Table using BaseTable and BasePagination */}
        <RolesTable
          roles={roles}
          isLoading={isLoading || isFetching}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
          canEdit={canEdit}
          canDelete={canDelete}
          onRowClick={setDetailTarget}
          selectedRoleId={detailTarget?.id}
          pagination={{
            count: matches.length,
            page,
            rowsPerPage: PAGE_SIZE,
            onPageChange: setPage,
          }}
        />
      </Card>

      <DeleteRoleDialog
        open={canDelete && Boolean(deleteTarget)}
        role={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
      <RoleDetailForm
        open={Boolean(detailTarget)}
        role={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
    </>
  );
}
