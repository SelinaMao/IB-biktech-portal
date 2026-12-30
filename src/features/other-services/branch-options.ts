import type { BranchItem } from "./other-services.types";

export function branchOptions({ data }: { data: BranchItem[] | { content: BranchItem[] } }) {
  const rows = Array.isArray(data) ? data : data?.content ?? [];
  return rows.flatMap((row) => {
    const value = String(row.id ?? "").trim();
    if (!value) return [];
    const label = row.name || row.nameEn || row.shortName || row.nameKm || row.code || value;
    return [{ value, label, code: String(row.code ?? "").trim() }];
  });
}

export function selectPickup(options: ReturnType<typeof branchOptions>, choice: string, code?: string) {
  if (choice) return options.find((item) => item.value === choice);
  return (code && options.find((item) => item.code === code)) || options[0];
}
