// components/ReportTable.tsx
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { ReportRow } from "../services/api";

type ReportTableProps = {
  data: ReportRow[];
};

export default function ReportTable({ data }: ReportTableProps) {
  if (!data.length) {
    return (
      <Paper sx={{ p: 3, textAlign: "center" }}>
        <Typography variant="body1">No worklogs found for the selected filters.</Typography>
      </Paper>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>User</TableCell>
            <TableCell>Issue</TableCell>
            <TableCell>Time Spent (hrs)</TableCell>
            <TableCell>Comment</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.started}</TableCell>
              <TableCell>{row.user}</TableCell>
              <TableCell>{row.issue}</TableCell>
              <TableCell>{row.time}</TableCell>
              <TableCell>{row.comment || "-"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
