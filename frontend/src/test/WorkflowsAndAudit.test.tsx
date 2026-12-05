import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Notifications from "../pages/common/Notifications";
import PlanValidationReportCard from "../components/nutrition/PlanValidationReportCard";
import HotelOrders from "../pages/hotel/Orders";
import PatientOrderDetails from "../pages/patient/hotel/OrderDetails";
import notificationService from "../services/notificationService";
import api from "../services/api";

describe("Audited Clinical & Hotel Workflows", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Notifications from array payload returned by notificationService", async () => {
    const spy = vi.spyOn(notificationService, "getMyNotifications").mockResolvedValue([
      {
        id: 1,
        title: "Plan Approved",
        message: "Your clinical diet plan is ready.",
        isRead: false,
        createdAt: "2026-12-05T10:00:00",
      },
    ]);

    render(
      <MemoryRouter>
        <Notifications />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Plan Approved")).toBeInTheDocument();
    });
    expect(screen.getByText(/1 unread notification/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it("parses JSON string validation reports in PlanValidationReportCard", () => {
    const json = JSON.stringify({
      overallStatus: "PASSED",
      totalDays: 30,
      passedDays: 30,
      regeneratedDays: 1,
      fallbackDays: 0,
      primarySource: "RULE_BASED",
      dayReports: [],
    });

    render(<PlanValidationReportCard reportJson={json} generationSource="RULE_BASED" />);

    expect(screen.getByText(/Post-Generation Safety & Validation Report/i)).toBeInTheDocument();
    expect(screen.getByText("PASSED")).toBeInTheDocument();
    expect(screen.getAllByText(/Rule-Based Catalog/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders valid kitchen order transitions and accurate patient order line prices", async () => {
    const getSpy = vi.spyOn(api, "get").mockImplementation((url) => {
      if (url === "/orders/hotel") {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 77,
                status: "PENDING",
                patientName: "Aarav Patil",
                deliveryAddress: "Pune",
                items: [{ mealName: "Moong Khichdi", quantity: 2 }],
              },
            ],
          },
        });
      }
      if (url === "/orders/77") {
        return Promise.resolve({
          data: {
            data: {
              id: 77,
              status: "CONFIRMED",
              totalAmount: 480,
              deliveryAddress: "Flat 5, Pune",
              specialInstructions: "No chili",
              items: [
                {
                  mealName: "Moong Khichdi",
                  quantity: 2,
                  unitPrice: 240,
                  totalPrice: 480,
                },
              ],
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    const { unmount } = render(
      <MemoryRouter>
        <HotelOrders />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Confirm Order" })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={["/patient/hotel/orders/77"]}>
        <Routes>
          <Route path="/patient/hotel/orders/:id" element={<PatientOrderDetails />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Order #77/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel Order" })).toBeInTheDocument();
    getSpy.mockRestore();
  });
});
