import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LabExtractionConfirmPanel from "../components/medical/LabExtractionConfirmPanel";
import laboratoryService from "../services/laboratoryService";
import { AuthContext } from "../context/AuthContext";
import Login from "../pages/auth/Login";

describe("Clinical Forms & Extraction Workflows", () => {
  it("displays unparseable lab values as blank for manual confirmation and never fabricates numbers", async () => {
    const extractSpy = vi.spyOn(laboratoryService, "extractLabReport").mockResolvedValue({
      reportId: null,
      fileName: "panel.pdf",
      extractionMethod: "PDFBOX_TEXT",
      ocrAvailable: false,
      status: "EXTRACTED",
      rawTextPreview: "Hemoglobin 10.5 g/dL | Serum Ferritin --- ng/mL",
      warnings: [],
      extractedValues: [
        {
          rawLabel: "Hemoglobin",
          canonicalName: "Hemoglobin",
          numericValue: 10.5,
          measuredValueText: "10.5",
          rawUnit: "g/dL",
          normalizedValue: 10.5,
          normalizedUnit: "g/dL",
          normalRange: "12.0 - 16.0",
          unitConverted: false,
          confidence: 0.96,
          confidenceLevel: "HIGH",
          needsManualEntry: false,
          extractionSource: "PDF_TEXT",
        },
        {
          rawLabel: "Serum Ferritin",
          canonicalName: "Serum Ferritin",
          numericValue: null,
          measuredValueText: "",
          rawUnit: "ng/mL",
          normalizedValue: null,
          normalizedUnit: "ng/mL",
          normalRange: "30 - 200",
          unitConverted: false,
          confidence: 0,
          confidenceLevel: "UNPARSEABLE",
          needsManualEntry: true,
          extractionSource: "PDF_TEXT",
          notes: "Value unreadable — enter manually",
        },
      ],
    });

    const createSpy = vi.spyOn(laboratoryService, "createReport").mockResolvedValue({ id: 55 });
    const confirmSpy = vi.spyOn(laboratoryService, "confirmLabValues").mockResolvedValue([]);
    const onConfirmed = vi.fn();

    const { container } = render(
      <LabExtractionConfirmPanel patientUserId={12} onConfirmed={onConfirmed} />
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const dummyPdf = new File(["%PDF-1.4"], "panel.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [dummyPdf] } });

    await waitFor(() => {
      expect(screen.getByDisplayValue("Hemoglobin")).toBeInTheDocument();
    });

    expect(screen.getByText(/High Confidence/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Enter Manually/i).length).toBeGreaterThanOrEqual(1);

    // Unparseable Ferritin measured value input must remain blank ("")
    const valueInputs = screen.getAllByPlaceholderText(/Leave blank if unavailable/i) as HTMLInputElement[];
    expect(valueInputs[0].value).toBe("10.5");
    expect(valueInputs[1].value).toBe("");

    fireEvent.click(screen.getByRole("button", { name: /Confirm & Save Values/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(confirmSpy).toHaveBeenCalledWith(
        55,
        expect.objectContaining({
          extractionMethod: "PDFBOX_TEXT",
          values: [
            expect.objectContaining({ parameterName: "Hemoglobin", value: "10.5" }),
          ],
        })
      );
    });

    extractSpy.mockRestore();
    createSpy.mockRestore();
    confirmSpy.mockRestore();
  });

  it("prompts for 6-digit TOTP code when login returns requires2fa", async () => {
    const loginMock = vi
      .fn()
      .mockResolvedValueOnce({ requires2fa: true, status: "TWO_FACTOR_REQUIRED" })
      .mockResolvedValueOnce({ accessToken: "jwt-ok", role: "DOCTOR" });

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: null, loading: false, login: loginMock, logout: vi.fn() }}>
          <Login />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("doctor@nutrisphere.com"), {
      target: { value: "doctor@nutrisphere.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "SecretPass!9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText("123456")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("123456"), { target: { value: "654321" } });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenNthCalledWith(2, "doctor@nutrisphere.com", "SecretPass!9", "654321");
    });
  });
});
