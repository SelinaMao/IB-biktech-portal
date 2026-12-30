import type { AuthenticatorRequest } from "@/features/authenticator";

export type CheckService = "stop" | "checkbook";

export type CheckBookBackendStatus =
  | "AWAITING_AUTHORIZATION"
  | "SUBMITTED"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "READY_PICK_UP";

export type CheckRequestStatusLabel =
  | "Awaiting phone authorization"
  | "Submitted"
  | "Pending back-office approval"
  | "Approved"
  | "Rejected"
  | "Ready Pick Up";

export interface CheckRequest {
  id: string;
  reference?: string;
  date: string;
  account: string;
  detail: string;
  contact?: { name: string; mobile: string };
  quantity: number;
  status?: CheckRequestStatusLabel;
}

export interface CreateCheckBookPayload {
  accountNumber: string;
  numberOfBooks: number;
  branchPickUp: string;
  contactPersonName: string;
  mobileNumber: string;
}

export interface CheckBookResponse {
  id: string;
  referenceId: string;
  accountNumber: string;
  numberOfBooks: number;
  branchPickUp: string;
  checkBookStatus: CheckBookBackendStatus;
  createdAt?: string | null;
  authenticator?: AuthenticatorRequest | null;
}

export interface CreateStopCheckBookPayload {
  accountNumber: string;
  checkNumberFrom: string;
  checkNumberTo: string;
}

export interface StopCheckBookResponse {
  id: string;
  referenceId: string;
  accountNumber: string;
  checkNumberFrom: string;
  checkNumberTo: string;
  status: CheckBookBackendStatus;
  createdAt?: string | null;
  authenticator?: AuthenticatorRequest | null;
}

export interface BranchItem {
  id: string | number;
  code?: string;
  name?: string;
  note?: string;
  nameEn?: string;
  nameKm?: string;
  shortName?: string;
  status?: string;
}
