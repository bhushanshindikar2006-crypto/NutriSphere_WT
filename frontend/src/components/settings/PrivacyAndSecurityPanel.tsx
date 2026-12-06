import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  KeyRound,
  Shield,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import api from "../../services/api";
import { disable2fa, enable2fa, getMe, setup2fa } from "../../services/authService";

interface ConsentState {
  shareLabsWithDoctor: boolean;
  shareLabsWithDietitian: boolean;
  shareLogsWithHotel: boolean;
  allowAiProcessing: boolean;
  allowEmailReminders: boolean;
}

export default function PrivacyAndSecurityPanel({
  role,
  onAccountDeleted,
}: {
  role?: string;
  onAccountDeleted?: () => void;
}) {
  const { t } = useTranslation();
  const isClinicalOrAdmin = ["DOCTOR", "DIETITIAN", "ADMIN"].includes(role || "");

  const [consent, setConsent] = useState<ConsentState>({
    shareLabsWithDoctor: true,
    shareLabsWithDietitian: true,
    shareLogsWithHotel: false,
    allowAiProcessing: true,
    allowEmailReminders: true,
  });
  const [consentMsg, setConsentMsg] = useState("");

  // DPDP Export & Erasure
  const [exporting, setExporting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [dpdpError, setDpdpError] = useState("");

  // TOTP 2FA (Clinical/Admin)
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [twoFaMsg, setTwoFaMsg] = useState("");
  const [twoFaErr, setTwoFaErr] = useState("");

  useEffect(() => {
    api
      .get("/privacy/consents")
      .then((res) => {
        const d = res.data?.data;
        if (d) {
          setConsent({
            shareLabsWithDoctor: Boolean(d.shareLabsWithDoctor),
            shareLabsWithDietitian: Boolean(d.shareLabsWithDietitian),
            shareLogsWithHotel: Boolean(d.shareLogsWithHotel),
            allowAiProcessing: Boolean(d.allowAiProcessing),
            allowEmailReminders: Boolean(d.allowEmailReminders),
          });
        }
      })
      .catch(() => {});

    if (isClinicalOrAdmin) {
      getMe()
        .then((u) => setTotpEnabled(Boolean(u?.totpEnabled)))
        .catch(() => {});
    }
  }, [isClinicalOrAdmin]);

  const toggleConsent = async (key: keyof ConsentState) => {
    const next = { ...consent, [key]: !consent[key] };
    setConsent(next);
    setConsentMsg("");
    try {
      await api.put("/privacy/consents", { [key]: next[key] });
      setConsentMsg("Consent preference saved.");
      setTimeout(() => setConsentMsg(""), 2500);
    } catch (_err) {
      setConsent(consent);
    }
  };

  const handleDpdpExport = async () => {
    setExporting(true);
    setDpdpError("");
    try {
      const res = await api.get("/privacy/export");
      const blob = new Blob([JSON.stringify(res.data?.data || res.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nutrisphere-dpdp-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setDpdpError(err?.response?.data?.message || "Failed to generate DPDP personal data export.");
    } finally {
      setExporting(false);
    }
  };

  const handleDpdpDelete = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    setDpdpError("");
    try {
      await api.delete("/privacy/account", { data: { reason: "DPDP Act 2023 User Request" } });
      if (onAccountDeleted) onAccountDeleted();
    } catch (err: any) {
      setDpdpError(err?.response?.data?.message || "Failed to erase account data. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const handleStart2faSetup = async () => {
    setTwoFaErr("");
    setTwoFaMsg("");
    try {
      const res = await setup2fa();
      setTotpSetup({ secret: res.secret, otpauthUri: res.otpauthUri });
    } catch (err: any) {
      setTwoFaErr(err?.response?.data?.message || "Could not initialize TOTP setup.");
    }
  };

  const handleConfirm2faEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaErr("");
    try {
      await enable2fa(totpCode);
      setTotpEnabled(true);
      setTotpSetup(null);
      setTotpCode("");
      setTwoFaMsg("Two-factor authentication is now ACTIVE.");
    } catch (err: any) {
      setTwoFaErr(err?.response?.data?.message || "Invalid 6-digit authenticator code.");
    }
  };

  const handleDisable2fa = async () => {
    setTwoFaErr("");
    try {
      await disable2fa(totpCode);
      setTotpEnabled(false);
      setTotpCode("");
      setTwoFaMsg("Two-factor authentication has been disabled.");
    } catch (err: any) {
      setTwoFaErr(err?.response?.data?.message || "Provide a valid 6-digit authenticator code to disable.");
    }
  };

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {/* Consent Management */}
      <div className="ns-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", color: "var(--ns-text)", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Shield size={18} color="var(--primary)" aria-hidden="true" />
              {t("privacy.consentTitle")}
            </h3>
            <p className="text-muted" style={{ margin: 0, fontSize: "0.84rem" }}>
              {t("privacy.consentSubtitle")}
            </p>
          </div>
          {consentMsg && (
            <span className="ns-chip ns-chip-success">
              <CheckCircle2 size={13} aria-hidden="true" /> {consentMsg}
            </span>
          )}
        </div>

        <div style={{ display: "grid", gap: "0.65rem", marginTop: "1rem" }}>
          {[
            { key: "shareLabsWithDoctor", label: "Share Laboratory Reports with Supervising Doctor" },
            { key: "shareLabsWithDietitian", label: "Share Laboratory Reports with Assigned Dietitian" },
            { key: "shareLogsWithHotel", label: "Allow Culinary Kitchen to View Dietary Meal Constraints" },
            { key: "allowAiProcessing", label: "Allow AI Provider Processing (Optional; falls back to Rule-Based if off)" },
            { key: "allowEmailReminders", label: "Receive Scheduled Meal, Hydration & Weekly Progress Emails" },
          ].map((item) => {
            const k = item.key as keyof ConsentState;
            return (
              <label
                key={item.key}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.75rem 1rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--ns-border)",
                  background: "var(--ns-surface-alt)",
                  cursor: "pointer",
                  gap: "1rem",
                }}
              >
                <span style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--ns-text)" }}>
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  checked={consent[k]}
                  onChange={() => toggleConsent(k)}
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* TOTP 2FA for Doctors, Dietitians, Admins */}
      {isClinicalOrAdmin && (
        <div className="ns-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.1rem", color: "var(--ns-text)", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <KeyRound size={18} color="var(--primary)" aria-hidden="true" />
                {t("privacy.twoFactorTitle")}
              </h3>
              <p className="text-muted" style={{ margin: 0, fontSize: "0.84rem" }}>
                Protect clinician and administrator access with an RFC-6238 authenticator app (Google Authenticator / Authy).
              </p>
            </div>
            <span className={totpEnabled ? "ns-chip ns-chip-success" : "ns-chip ns-chip-warning"}>
              <ShieldCheck size={13} aria-hidden="true" />
              {totpEnabled ? "2FA Enabled" : "2FA Not Enabled"}
            </span>
          </div>

          {twoFaMsg && (
            <div className="ns-alert ns-alert-success" style={{ marginTop: "0.85rem" }}>
              <CheckCircle2 size={15} aria-hidden="true" /> <span>{twoFaMsg}</span>
            </div>
          )}
          {twoFaErr && (
            <div className="ns-alert ns-alert-danger" style={{ marginTop: "0.85rem" }}>
              <AlertTriangle size={15} aria-hidden="true" /> <span>{twoFaErr}</span>
            </div>
          )}

          {!totpEnabled && !totpSetup && (
            <div style={{ marginTop: "1rem" }}>
              <button type="button" className="btn btn-primary" onClick={handleStart2faSetup}>
                Configure TOTP Authenticator
              </button>
            </div>
          )}

          {!totpEnabled && totpSetup && (
            <form onSubmit={handleConfirm2faEnable} style={{ display: "grid", gap: "0.8rem", marginTop: "1rem" }}>
              <div style={{ padding: "0.9rem", borderRadius: "var(--radius-md)", background: "var(--ns-surface-alt)", border: "1px solid var(--ns-border)", fontSize: "0.84rem" }}>
                <div><strong>Secret Key (Base32):</strong> <code>{totpSetup.secret}</code></div>
                <div style={{ marginTop: "0.35rem", wordBreak: "break-all" }}>
                  <strong>OTPAuth URI:</strong> <code>{totpSetup.otpauthUri}</code>
                </div>
              </div>
              <div>
                <label className="form-label">Enter 6-Digit Verification Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input-field"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "0.6rem" }}>
                <button type="submit" className="btn btn-primary">Verify &amp; Enable 2FA</button>
                <button type="button" className="btn btn-outline" onClick={() => setTotpSetup(null)}>Cancel</button>
              </div>
            </form>
          )}

          {totpEnabled && (
            <div style={{ display: "grid", gap: "0.65rem", marginTop: "1rem" }}>
              <label className="form-label">Enter current 6-digit code to disable 2FA</label>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input-field"
                  style={{ maxWidth: "180px" }}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                />
                <button type="button" className="btn btn-outline" onClick={handleDisable2fa}>
                  Disable 2FA
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* DPDP Act 2023 Export & Delete */}
      <div className="ns-card">
        <h3 style={{ margin: "0 0 0.3rem 0", fontSize: "1.1rem", color: "var(--ns-text)" }}>
          DPDP Act 2023 Data Rights
        </h3>
        <p className="text-muted" style={{ margin: "0 0 1rem 0", fontSize: "0.84rem" }}>
          Exercise your right to obtain a portable copy of your health &amp; nutrition records or permanently erase personal identifiers.
        </p>

        {dpdpError && (
          <div role="alert" className="ns-alert ns-alert-danger" style={{ marginBottom: "1rem" }}>
            <AlertTriangle size={15} aria-hidden="true" /> <span>{dpdpError}</span>
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
          <button type="button" className="btn btn-outline" disabled={exporting} onClick={handleDpdpExport}>
            <Download size={16} aria-hidden="true" />
            {exporting ? "Preparing Export..." : t("privacy.dpdpExportTitle")}
          </button>
        </div>

        <div
          style={{
            padding: "1rem",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--ns-danger-border, #fecaca)",
            background: "var(--ns-danger-bg, #fef2f2)",
            display: "grid",
            gap: "0.65rem",
          }}
        >
          <div style={{ fontWeight: 700, color: "var(--ns-danger-text, #991b1b)", fontSize: "0.92rem" }}>
            {t("privacy.dpdpDeleteTitle")}
          </div>
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--ns-danger-text, #7f1d1d)" }}>
            Type <strong>DELETE</strong> below to anonymize your account and erase all personal logs, food logs, water logs, and lab records.
          </p>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <input
              type="text"
              className="input-field"
              style={{ maxWidth: "200px" }}
              placeholder="Type DELETE"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
            />
            <button
              type="button"
              className="btn"
              disabled={deleting || deleteConfirmText.trim().toUpperCase() !== "DELETE"}
              onClick={handleDpdpDelete}
              style={{
                background: "#dc2626",
                color: "#ffffff",
                opacity: deleteConfirmText.trim().toUpperCase() === "DELETE" ? 1 : 0.5,
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
              {deleting ? "Erasing..." : "Erase Account & Data"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
