// services/api.ts
import axios from "axios";

export type ReportRow = {
  id: string;
  user: string;
  issue: string;
  issueKey: string;
  started: string;
  time: number;
  timeSpentSeconds: number;
  comment: string;
};

export type ReportSummary = {
  totalEntries: number;
  totalHours: number;
  users: number;
  issues: number;
};

export type ReportResponse = {
  rows: ReportRow[];
  summary: ReportSummary;
};

export type ReportFilters = {
  users: string;
  from: string;
  to: string;
};

export const fetchReport = async (filters: ReportFilters) => {
  const response = await axios.post<ReportResponse>("/api/report", filters);
  return response.data;
};
