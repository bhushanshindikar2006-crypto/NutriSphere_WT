import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page?: number;
  totalPages?: number;
  onPageChange: (nextPage: number) => void;
}

export default function Pagination({ page = 0, totalPages = 1, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="ns-pagination">
      <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)} className="ns-page-btn" aria-label="Previous page">
        <ChevronLeft size={16} />
      </button>
      <span className="text-muted" style={{ fontSize: "0.875rem" }}>
        Page {page + 1} of {totalPages}
      </span>
      <button type="button" disabled={page >= totalPages - 1} onClick={() => onPageChange(page + 1)} className="ns-page-btn" aria-label="Next page">
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
