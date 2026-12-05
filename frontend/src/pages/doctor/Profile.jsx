import { useContext, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { 
  Stethoscope, 
  Mail, 
  Award, 
  Edit3, 
  Phone, 
  Building, 
  DollarSign, 
  Save, 
  X, 
  CheckCircle2 
} from "lucide-react";
import api from "../../services/api";
import { formatCurrency } from "../../utils/formatters";
import Card from "../../components/common/Card";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSkeleton from "../../components/common/LoadingSkeleton";
import ErrorState from "../../components/common/ErrorState";
import FormField from "../../components/common/FormField";

export default function Profile() {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(searchParams.get("edit") === "true");
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [saveError, setSaveError] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    specialization: "",
    hospital: "",
    hospitalName: "",
    phone: "",
    consultationFee: 800,
    bio: "",
  });

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/doctors/profile");
      const p = res.data?.data || res.data;
      if (p) {
        setProfile(p);
        setFormData({
          firstName: p.firstName || user?.firstName || "",
          lastName: p.lastName || user?.lastName || "",
          specialization: p.specialization || "",
          hospital: p.hospitalName || p.hospital || "",
          hospitalName: p.hospitalName || p.hospital || "",
          phone: p.phoneNumber || p.phone || "",
          consultationFee: p.consultationFee != null ? p.consultationFee : 800,
          bio: p.bio || "",
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load physician profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    setIsEditing(searchParams.get("edit") === "true");
  }, [searchParams]);

  const toggleEdit = (mode) => {
    setIsEditing(mode);
    setSearchParams(mode ? { edit: "true" } : {});
    setSuccessMsg("");
    setSaveError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setSaveError("");
    try {
      const payload = {
        ...formData,
        phoneNumber: formData.phone,
        hospitalName: formData.hospital || formData.hospitalName,
        consultationFee: Number(formData.consultationFee) || 0,
      };
      const res = await api.put("/doctors/profile", payload);
      const updated = res.data?.data || res.data;
      setProfile(updated || ((prev) => ({
        ...prev,
        ...payload,
      })));
      setSuccessMsg("Physician profile successfully updated.");
      setTimeout(() => {
        toggleEdit(false);
      }, 800);
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to update physician profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "1rem" }}>
        <LoadingSkeleton variant="profile" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "1rem" }}>
        <ErrorState error={error} onRetry={fetchProfile} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      {/* Header Banner */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ margin: "0 0 0.25rem 0" }}>Physician Profile</h2>
          <p className="text-muted" style={{ margin: 0 }}>
            Medical registration, clinical department, and consultation parameters.
          </p>
        </div>
        <div>
          {isEditing ? (
            <button
              onClick={() => toggleEdit(false)}
              className="btn btn-outline"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
            >
              <X size={16} /> Cancel Editing
            </button>
          ) : (
            <button
              onClick={() => toggleEdit(true)}
              className="btn btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
            >
              <Edit3 size={16} /> Edit Profile
            </button>
          )}

        </div>
      </div>

      {saveError && (
        <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.85rem 1.25rem", borderRadius: "10px", fontSize: "0.875rem", fontWeight: 600 }}>
          {saveError}
        </div>
      )}

      {successMsg && (
        <div style={{
          background: "#ecfdf5",
          border: "1px solid #a7f3d0",
          color: "#065f46",
          padding: "0.85rem 1.25rem",
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          fontSize: "0.875rem",
          fontWeight: 600,
        }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>{successMsg}</span>
        </div>
      )}

      {isEditing ? (
        /* SINGLE-COLUMN VERTICAL EDIT FORM */
        <Card title="Edit Medical Credentials" subtitle="All fields use vertical single-column layout for clarity.">
          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <FormField
              label="First Name"
              required
              name="firstName"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              placeholder="e.g. Rajesh"
            />

            <FormField
              label="Last Name"
              required
              name="lastName"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              placeholder="e.g. Kulkarni"
            />

            <FormField
              label="Medical Specialty"
              required
              name="specialization"
              value={formData.specialization}
              onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
              placeholder="e.g. Endocrinology & Internal Medicine"
              helperText="Primary clinical specialization"
            />

            <FormField
              label="Hospital / Clinic Facility"
              name="hospital"
              value={formData.hospital}
              onChange={(e) => setFormData({ ...formData, hospital: e.target.value, hospitalName: e.target.value })}
              placeholder="e.g. Fortis Hospital, Department of Endocrinology"
            />

            <FormField
              label="Contact Phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="e.g. +91 98199 87654"
            />

            <FormField
              label="Consultation Fee (INR)"
              type="number"
              name="consultationFee"
              value={formData.consultationFee}
              onChange={(e) => setFormData({ ...formData, consultationFee: e.target.value })}
              placeholder="800"
              helperText="Per-consultation rate in Indian Rupees"
            />

            <FormField
              label="Physician Bio & Background"
              type="textarea"
              rows={4}
              name="bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Clinical practice background, hospital affiliations, research interests..."
            />

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => toggleEdit(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
              >
                <Save size={16} />
                {saving ? "Saving Changes..." : "Save Profile"}
              </button>
            </div>
          </form>
        </Card>
      ) : (
        /* VIEW MODE */
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginBottom: "1.5rem" }}>
            <div style={{
              width: "68px",
              height: "68px",
              borderRadius: "50%",
              background: "var(--primary-light)",
              color: "var(--primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.75rem",
              fontWeight: 800,
            }}>
              <Stethoscope size={36} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
                  Dr. {profile?.firstName} {profile?.lastName}, MD
                </h3>
                <StatusBadge status="ACTIVE">Licensed Physician</StatusBadge>
              </div>
              <span style={{ color: "var(--primary)", fontSize: "0.9rem", fontWeight: 600 }}>
                {profile?.specialization}
              </span>
            </div>
          </div>

          {profile?.bio && (
            <p style={{ lineHeight: 1.6, color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
              {profile.bio}
            </p>
          )}

          {/* SINGLE COLUMN CLINICAL ATTRIBUTES */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Award size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Medical Council Registration</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.licenseNumber || user?.licenseNumber || "N/A"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <DollarSign size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Consultation Fee</span>
                <strong style={{ fontSize: "0.95rem", color: "var(--primary)" }}>
                  {formatCurrency(profile?.consultationFee != null ? profile.consultationFee : 800)}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Building size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Affiliated Hospital / Center</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.hospitalName || profile?.hospital || "Not specified"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Mail size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Registered Email</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.email || user?.email}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Phone size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Clinic Phone</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.phoneNumber || profile?.phone || "Not specified"}</strong>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
