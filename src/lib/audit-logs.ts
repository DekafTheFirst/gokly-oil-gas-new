import { apiFetch } from "./api";
import { getAuthToken } from "./auth";

export interface AuditLogEntry {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  user_id: number | null;
  user_name: string | null;
  user_email: string | null;
  user_role: string | null;
}

export interface AuditLogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  from: number;
  to: number;
}

export const fetchAuditLogs = async (
  page = 1,
  limit = 25,
  filters: { action?: string; entity_type?: string; search?: string } = {},
): Promise<{ entries: AuditLogEntry[]; pagination: AuditLogPagination }> => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.action) params.set("action", filters.action);
  if (filters.entity_type) params.set("entity_type", filters.entity_type);
  if (filters.search) params.set("search", filters.search);
  return apiFetch(`/audit-logs?${params}`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
};

export const fetchAuditFacets = async (): Promise<{ actions: string[]; entity_types: string[] }> => {
  return apiFetch("/audit-logs/facets", {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
};
