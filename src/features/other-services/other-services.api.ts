import { adminApi } from "@/config/api.config";
import { baseApi } from "@/store/baseApi";
import { transformResponse, type TransformResponse } from "@/utils/transform-response";
import type { PageResponse } from "@core/types/pagination";

import { branchOptions } from "./branch-options";
import type {
  CheckBookBackendStatus,
  CheckBookResponse,
  CreateCheckBookPayload,
  CreateStopCheckBookPayload,
  StopCheckBookResponse,
} from "./other-services.types";

const bank = (path: string) => `bank/${path}`;
const fill = (path: string, key: string, value: string) =>
  path.replace(`{${key}}`, encodeURIComponent(value));

export interface ListCheckRequestsParams {
  status?: CheckBookBackendStatus;
  page?: number;
  size?: number;
}

export const otherServicesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listCheckBooks: build.query<PageResponse<CheckBookResponse>, ListCheckRequestsParams | void>({
      query: (params) => {
        const query = new URLSearchParams();
        if (params?.status) query.set("status", params.status);
        if (params?.page !== undefined) query.set("page", String(params.page));
        query.set("size", String(params?.size ?? 100));
        return bank(`${adminApi.CHECKBOOK.LIST}?${query.toString()}`);
      },
      transformResponse: (res: TransformResponse<PageResponse<CheckBookResponse>>) =>
        transformResponse(res),
      providesTags: [{ type: "CheckBook" as const, id: "LIST" }],
    }),

    createCheckBook: build.mutation<CheckBookResponse, CreateCheckBookPayload>({
      query: (body) => ({
        url: bank(adminApi.CHECKBOOK.CREATE),
        method: "POST",
        body,
      }),
      transformResponse: (res: TransformResponse<CheckBookResponse>) => transformResponse(res),
      invalidatesTags: (result) => result ? [{ type: "CheckBook" as const, id: "LIST" }] : [],
    }),

    renewCheckBookAuthenticator: build.mutation<CheckBookResponse, string>({
      query: (id) => ({
        url: bank(fill(adminApi.CHECKBOOK.RENEW_AUTHENTICATOR, "id", id)),
        method: "POST",
      }),
      transformResponse: (res: TransformResponse<CheckBookResponse>) => transformResponse(res),
    }),

    listStopCheckBooks: build.query<PageResponse<StopCheckBookResponse>, ListCheckRequestsParams | void>({
      query: (params) => {
        const query = new URLSearchParams();
        if (params?.status) query.set("status", params.status);
        if (params?.page !== undefined) query.set("page", String(params.page));
        query.set("size", String(params?.size ?? 100));
        return bank(`${adminApi.CHECKBOOK.STOP_LIST}?${query.toString()}`);
      },
      transformResponse: (res: TransformResponse<PageResponse<StopCheckBookResponse>>) =>
        transformResponse(res),
      providesTags: [{ type: "StopCheckBook" as const, id: "LIST" }],
    }),

    createStopCheckBook: build.mutation<StopCheckBookResponse, CreateStopCheckBookPayload>({
      query: (body) => ({
        url: bank(adminApi.CHECKBOOK.STOP_CREATE),
        method: "POST",
        body,
      }),
      transformResponse: (res: TransformResponse<StopCheckBookResponse>) => transformResponse(res),
      invalidatesTags: [{ type: "StopCheckBook" as const, id: "LIST" }],
    }),

    renewStopCheckBookAuthenticator: build.mutation<StopCheckBookResponse, string>({
      query: (id) => ({
        url: bank(fill(adminApi.CHECKBOOK.STOP_RENEW_AUTHENTICATOR, "id", id)),
        method: "POST",
      }),
      transformResponse: (res: TransformResponse<StopCheckBookResponse>) => transformResponse(res),
    }),

    getPickupBranchCode: build.query<string, string>({
      query: (accountNumber) => ({
        url: bank(adminApi.ACCOUNT.DETAIL),
        method: "POST",
        body: { accountNumber },
      }),
      transformResponse: ({ data }: TransformResponse<{ branchCode?: string }>) =>
        String(data?.branchCode ?? "").trim(),
    }),

    listBranches: build.query<ReturnType<typeof branchOptions>, void>({
      async queryFn(_arg, _api, _extra, fetch) {
        const primary = await fetch(bank(adminApi.BRANCH.LIST));
        if (primary.error) return { error: primary.error };
        type BranchResponse = Parameters<typeof branchOptions>[0];
        const options = branchOptions(primary.data as BranchResponse);
        if (options.length || process.env.NODE_ENV !== "development") return { data: options };

        const alternate = await fetch(bank(adminApi.BRANCH.BUSINESS));
        if (alternate.error) return { data: options };
        return { data: branchOptions(alternate.data as BranchResponse) };
      },
      providesTags: [{ type: "Branch" as const, id: "LIST" }],
    }),
  }),
});

export const {
  useListCheckBooksQuery,
  useCreateCheckBookMutation,
  useRenewCheckBookAuthenticatorMutation,
  useListStopCheckBooksQuery,
  useCreateStopCheckBookMutation,
  useRenewStopCheckBookAuthenticatorMutation,
  useListBranchesQuery,
  useGetPickupBranchCodeQuery,
} = otherServicesApi;
