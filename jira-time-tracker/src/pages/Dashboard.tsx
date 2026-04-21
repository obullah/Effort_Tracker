// pages/Dashboard.tsx
import { Alert, Box, Paper, Stack, Typography } from "@mui/material";
import axios from "axios";
import { useState } from "react";
import Filters from "../components/Filters";
import ExportButton from "../components/ExportButton";
import ReportTable from "../components/ReportTable";
import {
  fetchReport,
  type ReportFilters,
  type ReportRow,
  type ReportSummary,
} from "../services/api";

const emptySummary: ReportSummary = {
  totalEntries: 0,
  totalHours: 0,
  users: 0,
  issues: 0,
};

export default function Dashboard() {
  const [data, setData] = useState<ReportRow[]>([]);
  const [summary, setSummary] = useState<ReportSummary>(emptySummary);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (filters: ReportFilters) => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetchReport(filters);
      setData(res.rows);
      setSummary(res.summary);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : "Something went wrong while loading the report";

      setData([]);
      setSummary(emptySummary);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, rgba(15, 118, 110, 0.16), transparent 28%), linear-gradient(180deg, #f7faf7 0%, #eef6f3 100%)",
        px: { xs: 2, md: 4 },
        py: { xs: 3, md: 6 },
      }}
    >
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="overline" color="text.secondary">
              Effort Tracker
            </Typography>
          <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
            Jira Time Report
          </Typography>
          <Typography color="text.secondary">
            Filter worklogs by date and optional user list, then export the result as CSV.
          </Typography>
        </Box>

        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Filters isLoading={isLoading} onSearch={handleSearch} />
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Typography variant="overline" color="text.secondary">
                  Entries
                </Typography>
                <Typography variant="h5">{summary.totalEntries}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Typography variant="overline" color="text.secondary">
                  Hours
                </Typography>
                <Typography variant="h5">{summary.totalHours}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Typography variant="overline" color="text.secondary">
                  Users
                </Typography>
                <Typography variant="h5">{summary.users}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Typography variant="overline" color="text.secondary">
                  Issues
                </Typography>
                <Typography variant="h5">{summary.issues}</Typography>
              </Paper>
            </Stack>
            <Box>
              <ExportButton data={data} disabled={isLoading} />
            </Box>
          </Stack>
        </Paper>

        {error ? <Alert severity="error">{error}</Alert> : null}

          <ReportTable data={data} />
        </Stack>
      </Box>
    </Box>
  );
}
