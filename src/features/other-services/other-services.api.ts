import { adminApi } from "@/config/api.config";
import { baseApi } from "@/store/baseApi";
import { transformResponse, type TransformResponse } from "@/utils/transform-response";
import type { PageResponse } from "@core/types/pagination";

import type {
  BranchItem,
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
      invalidatesTags: [{ type: "CheckBook" as const, id: "LIST" }],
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

    listBranches: build.query<BranchItem[], void>({
      query: () => bank(`${adminApi.BRANCH.LIST}?size=200`),
      transformResponse: (res: TransformResponse<PageResponse<BranchItem> | BranchItem[]>) => {
        const data = transformResponse(res);
        if (Array.isArray(data)) return data;
        return data?.content ?? [];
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
} = otherServicesApi;
