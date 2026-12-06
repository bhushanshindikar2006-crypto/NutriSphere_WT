import React, { useState } from "react";
import { Lock, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { changePassword } from "../../services/userService";

export default function PasswordChangeCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwError, setPwError] = useState("");

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError("Please fill in all password fields.");
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    try {
      setPwLoading(true);
      await changePassword({ currentPassword, newPassword });
      setPwSuccess("Password successfully updated!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPwError(err?.response?.data?.message || err?.message || "Failed to update password. Verify current password.");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="ns-card">
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
        <Lock size={18} color="#0284c7" />
        <h3 style={{ margin: 0, fontSize: "1.15rem", color: "var(--ns-text)" }}>
          Security &amp; Change Password
        </h3>
      </div>
      <p className="text-muted" style={{ margin: "0 0 1.25rem 0", fontSize: "0.85rem" }}>
        Ensure your clinical account stays secure by using a strong password with at least 8 characters.
      </p>

      {pwSuccess && (
        <div className="ns-alert ns-alert-success" style={{ marginBottom: "1rem" }}>
          <CheckCircle2 size={18} /> <span>{pwSuccess}</span>
        </div>
      )}

      {pwError && (
        <div role="alert" className="ns-alert ns-alert-danger" style={{ marginBottom: "1rem" }}>
          <AlertCircle size={18} /> <span>{pwError}</span>
        </div>
      )}

      <form onSubmit={handlePasswordSubmit} style={{ display: "grid", gap: "1rem", maxWidth: "540px" }}>
        <div>
          <label className="form-label" htmlFor="settings-cur-pw">Current Password</label>
          <div style={{ position: "relative" }}>
            <input
              id="settings-cur-pw"
              type={showPassword ? "text" : "password"}
              className="input-field"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              style={{ width: "100%", paddingRight: "2.5rem" }}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: "absolute",
                right: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--ns-text-muted)",
              }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="settings-new-pw">New Password (minimum 8 characters)</label>
          <input
            id="settings-new-pw"
            type={showPassword ? "text" : "password"}
            className="input-field"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new strong password"
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="settings-conf-pw">Confirm New Password</label>
          <input
            id="settings-conf-pw"
            type={showPassword ? "text" : "password"}
            className="input-field"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <button type="submit" disabled={pwLoading} className="btn btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            <ShieldCheck size={16} />
            {pwLoading ? "Updating Password..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
