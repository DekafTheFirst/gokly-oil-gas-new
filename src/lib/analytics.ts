import { apiFetch } from "./api";
import { getAuthToken } from "./auth";

export type AnalyticsGranularity = "day" | "month" | "quarter" | "year";

export interface AnalyticsPoint {
  period: string;
  label: string;
  revenue: number;
  trainees: number;
  courses: number;
}

export const fetchAnalyticsSeries = async (
  granularity: AnalyticsGranularity,
): Promise<{ granularity: AnalyticsGranularity; series: AnalyticsPoint[] }> => {
  return apiFetch(`/analytics/series?granularity=${granularity}`, {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
};
