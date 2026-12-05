import { ReactNode } from "react";

export interface TableColumn<T = Record<string, any>> {
  header: string;
  accessor?: string;
  render?: (row: T) => ReactNode;
}

interface DataTableProps<T = Record<string, any>> {
  columns?: TableColumn<T>[];
  data?: T[];
  keyField?: string;
  emptyMessage?: string;
}

export default function DataTable<T extends Record<string, any>>({
  columns = [],
  data = [],
  keyField = "id",
  emptyMessage = "No records found.",
}: DataTableProps<T>) {
  return (
    <div className="ns-table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th key={idx}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length || 1} style={{ textAlign: "center", color: "var(--ns-text-muted)", padding: "2rem" }}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr key={String(row[keyField] ?? rowIdx)}>
                {columns.map((col, colIdx) => (
                  <td key={colIdx}>
                    {col.render ? col.render(row) : (col.accessor ? row[col.accessor] : null)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
