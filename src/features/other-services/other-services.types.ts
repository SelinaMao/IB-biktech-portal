export type CheckService = "stop" | "checkbook";

export interface CheckRequest {
  id: string;
  reference?: string;
  date: string;
  account: string;
  detail: string;
  contact?: { name: string; mobile: string };
  quantity: number;
  status: "Draft" | "Submitted" | "Approved" | "Pending" | "Rejected";
}
