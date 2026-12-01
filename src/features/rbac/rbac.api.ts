import { baseApi } from "@/store/baseApi";
import { adminApi } from "@/config/api.config";
import { stripSmeText } from "@/utils/helper";
import { transformResponse, type TransformResponse } from "@/utils/transform-response";
import type {
  BusinessFunction,
  CreateRolePayload,
  ListOrgRolesArgs,
  ListRolesArgs,
  OrgChange,
  OrgRole,
  PermissionTree,
  Role,
  RoleGrid,
  UpdateRoleApproverPayload,
  UpdateRolePermissionsPayload,
} from "./rbac.types";

/**
 * RBAC endpoints, injected into the single root `baseApi` (one cache, one
 * middleware — see src/store/baseApi.ts). Follows the feature pattern:
 * src/features/<feature>/<feature>.api.ts + injectEndpoints.
 *
 * These endpoints have no hand-written BFF route, so they ride the transparent
 * passthrough at `/api/bank/[...path]` — hence the `bank/` prefix on every URL.
 * The core response envelope (`{ success, data, ... }`) is unwrapped to its
 * `data` by `transformResponse`.
 */

/** Prefix a registry path so it lands on the BFF passthrough route. */
const bank = (path: string) => `bank/${path}`;

/** Fill the `{id}` template in a registry path. */
const withId = (path: string, id: string) =>
  path.replace("{id}", encodeURIComponent(id));

export const rbacApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** `org/roles` returns a plain array — no `Page` envelope, no total count. */
    listRoles: build.query<Role[], ListRolesArgs | void>({
      query: (args) => {
        // org/roles filters server-side on `search` (name and description) and answers
        // with the whole matching list — there is no pagination envelope, so the page
        // slices what comes back.
        const { search, channel } = args ?? {};
        const params = new URLSearchParams();
        if (search?.trim()) params.set("search", search.trim());
        if (channel) params.set("channel", channel);
        const query = params.toString();
        return query ? `${bank(adminApi.ROLE.LIST)}?${query}` : bank(adminApi.ROLE.LIST);
      },
      transformResponse: (response: any) => {
        const data = response?.data !== undefined ? response.data : response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.content)) return data.content;
        if (Array.isArray(data?.roles)) return data.roles;
        if (Array.isArray(data?.items)) return data.items;
        if (Array.isArray(data?.records)) return data.records;
        return [];
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map((role) => ({
                type: "Role" as const,
                id: role.id,
              })),
              { type: "Role" as const, id: "LIST" },
            ]
          : [{ type: "Role" as const, id: "LIST" }],
    }),

    /**
     * GET org/roles — role options for the Create/Edit User wizard's Role
     * select. Returns a plain array under `data`, not a `Page` envelope.
     */
    listOrgRoles: build.query<OrgRole[], ListOrgRolesArgs | void>({
      query: (args) => {
        const { search, channel } = (args ?? {}) as { search?: string; channel?: string };
        const params = new URLSearchParams();
        if (search?.trim()) params.set("search", search.trim());
        if (channel) params.set("channel", channel);
        const query = params.toString();
        return query ? `${bank(adminApi.ORG_ROLE.LIST)}?${query}` : bank(adminApi.ORG_ROLE.LIST);
      },
      transformResponse: (response: any) => {
        const data = response?.data !== undefined ? response.data : response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.content)) return data.content;
        if (Array.isArray(data?.roles)) return data.roles;
        if (Array.isArray(data?.items)) return data.items;
        if (Array.isArray(data?.records)) return data.records;
        return [];
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map((role) => ({
                type: "Role" as const,
                id: role.id,
              })),
              { type: "Role" as const, id: "LIST" },
              { type: "Role" as const, id: "ORG_LIST" },
            ]
          : [
              { type: "Role" as const, id: "LIST" },
              { type: "Role" as const, id: "ORG_LIST" },
            ],
    }),

    /** GET org/roles/{id} — single role, same shape as a `listRoles` row. */
    getRoleDetail: build.query<Role, string>({
      query: (id) => bank(withId(adminApi.ROLE.DETAIL, id)),
      transformResponse,
      providesTags: (_result, _error, id) => [{ type: "Role", id }],
    }),

    createRole: build.mutation<Role, CreateRolePayload>({
      query: (body) => ({
        url: bank(adminApi.ROLE.CREATE),
        method: "POST",
        body,
      }),
      transformResponse,
      invalidatesTags: [
        { type: "Role", id: "LIST" },
        { type: "Role", id: "CHANGES" },
      ],
    }),

    updateRolePermissions: build.mutation<Role, UpdateRolePermissionsPayload>({
      query: ({ id, permissionCodes, approvalAuthorities, allowSelfApproval }) => ({
        url: bank(withId(adminApi.ROLE.UPDATE_PERMISSIONS, id)),
        method: "PUT",
        body: { permissionCodes, approvalAuthorities, allowSelfApproval },
      }),
      transformResponse,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Role", id },
        { type: "Role", id: "LIST" },
        { type: "Role", id: "CHANGES" },
      ],
    }),

    /** Whether holders of this role may approve. Eligibility is the role, not a per-action grant. */
    updateRoleApprover: build.mutation<Role, UpdateRoleApproverPayload>({
      query: ({ id, isApprover }) => ({
        url: bank(withId(adminApi.ROLE.UPDATE_APPROVER, id)),
        method: "PATCH",
        body: { isApprover },
      }),
      transformResponse,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Role" as const, id },
        { type: "Role" as const, id: "LIST" },
      ],
    }),

    deleteRole: build.mutation<void, string>({
      query: (id) => ({
        url: bank(withId(adminApi.ROLE.DELETE, id)),
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Role", id },
        { type: "Role", id: "LIST" },
        { type: "Role", id: "CHANGES" },
      ],
    }),

    /** Pending maker-checker org changes (e.g. newly created roles waiting for approval). */
    listOrgChanges: build.query<OrgChange[], void>({
      query: () => bank(adminApi.ORG_CHANGE.LIST),
      transformResponse: (response: any) => {
        const data = response?.data !== undefined ? response.data : response;
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.content)) return data.content;
        if (Array.isArray(data?.changes)) return data.changes;
        if (Array.isArray(data?.items)) return data.items;
        if (Array.isArray(data?.records)) return data.records;
        return [];
      },
      providesTags: [{ type: "Role" as const, id: "CHANGES" }],
    }),

    /** The catalogue, for a role that does not exist yet. */
    businessFunctions: build.query<BusinessFunction[], void>({
      query: () => bank("functions"),
      transformResponse: (response: TransformResponse<BusinessFunction[]>) =>
        (transformResponse(response) ?? []).map((fn) => ({
          ...fn,
          name: stripSmeText(fn.name),
          description: fn.description ? stripSmeText(fn.description) : fn.description,
        })),
      providesTags: [{ type: "Permission", id: "FUNCTIONS" }],
    }),

    /** What one of this organization's roles grants, function by function and verb by verb. */
    roleGrid: build.query<RoleGrid, string>({
      query: (roleId) => bank(`org/roles/${roleId}/functions`),
      transformResponse: (response: TransformResponse<RoleGrid>) => {
        const grid = transformResponse(response);
        return {
          ...grid,
          functions: (grid?.functions ?? []).map((fn) => ({
            ...fn,
            name: stripSmeText(fn.name),
          })),
        };
      },
      providesTags: (_r, _e, roleId) => [{ type: "Role", id: roleId }],
    }),

    permissionTree: build.query<PermissionTree, void>({
      query: () => bank(adminApi.PERMISSION.TREE),
      transformResponse: (response: TransformResponse<PermissionTree>) => {
        const tree = transformResponse(response);
        return {
          ...tree,
          channels: (tree?.channels ?? []).map((ch) => ({
            ...ch,
            modules: (ch.modules ?? []).map((mod) => ({
              ...mod,
              permissions: (mod.permissions ?? []).map((p) => ({
                ...p,
                description: p.description ? stripSmeText(p.description) : p.description,
              })),
            })),
          })),
        };
      },
      providesTags: [{ type: "Permission", id: "TREE" }],
    }),
  }),
});

export const {
  useListRolesQuery,
  useListOrgRolesQuery,
  useListOrgChangesQuery,
  useGetRoleDetailQuery,
  useCreateRoleMutation,
  useUpdateRoleApproverMutation,
  useUpdateRolePermissionsMutation,
  useDeleteRoleMutation,
  useBusinessFunctionsQuery,
  useRoleGridQuery,
  usePermissionTreeQuery,
} = rbacApi;
