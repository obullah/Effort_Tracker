import type { ReportRow } from "../services/api";

type ExportButtonProps = {
  data: ReportRow[];
  disabled?: boolean;
};

export default function ExportButton({ data, disabled }: ExportButtonProps) {
  const downloadCSV = () => {
    if (!data.length) {
      return;
    }

    const csv = [
      ["Date", "User", "Issue", "Time (hrs)", "Comment"],
      ...data.map((row) => [
        row.started,
        row.user,
        row.issue,
        row.time,
        row.comment.replaceAll(",", " "),
      ]),
    ]
      .map((e) => e.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "report.csv";
    a.click();
  };

  return (
    <button onClick={downloadCSV} disabled={disabled || !data.length}>
      Export CSV
    </button>
  );
}
