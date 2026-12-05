import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import StatusBadge from "../components/common/StatusBadge";
import ProgressRing from "../components/common/ProgressRing";
import EmptyState from "../components/common/EmptyState";
import ErrorState from "../components/common/ErrorState";
import Loading from "../components/common/Loading";

describe("Shared Common Components", () => {
  it("renders StatusBadge with both icon and human-readable text", () => {
    const { container } = render(<StatusBadge status="APPROVED" />);
    expect(screen.getByText(/Approved/i)).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders ProgressRing with clamped percentage and label", () => {
    render(<ProgressRing percent={135} label="78%" />);
    expect(screen.getByText("78%")).toBeInTheDocument();
    const ring = screen.getByRole("progressbar");
    expect(ring).toHaveAttribute("aria-valuenow", "100");
  });

  it("renders EmptyState and action button", () => {
    render(
      <EmptyState
        title="No Reports Yet"
        description="Upload a lab report to start."
        action={<button type="button">Upload Now</button>}
      />
    );
    expect(screen.getByText("No Reports Yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload Now" })).toBeInTheDocument();
  });

  it("renders ErrorState and triggers retry handler", () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Load Failed" message="Network timeout" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Network timeout");
    fireEvent.click(screen.getByRole("button", { name: /Try Again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders Loading state with message", () => {
    render(<Loading message="Fetching targets..." />);
    expect(screen.getByRole("status")).toHaveTextContent("Fetching targets...");
  });
});
