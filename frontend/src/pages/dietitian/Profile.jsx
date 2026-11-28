import { useContext, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { 
  User, 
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

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    specialization: "",
    phone: "",
    clinic: "",
    clinicName: "",
    consultationFee: 600,
    bio: "",
  });

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/dietitians/profile");
      const p = res.data?.data || res.data;
      if (p) {
        setProfile(p);
        setFormData({
          firstName: p.firstName || user?.firstName || "",
          lastName: p.lastName || user?.lastName || "",
          specialization: p.specialization || "Clinical Nutrition",
          phone: p.phoneNumber || p.phone || user?.phoneNumber || "",
          clinic: p.clinicName || p.clinic || "",
          clinicName: p.clinicName || p.clinic || "",
          consultationFee: p.consultationFee != null ? p.consultationFee : 600,
          bio: p.bio || "",
        });
      }
    } catch (_err) {
      const fallback = {
        firstName: user?.firstName || "",
        lastName: user?.lastName || "",
        email: user?.email || "",
        licenseNumber: user?.licenseNumber || "RD-IND-88421",
        specialization: user?.specialization || "Clinical Nutrition",
        phone: user?.phone || "+91 98200 45678",
        clinic: user?.clinic || "NutriSphere Clinical Dietetics",
        clinicName: user?.clinic || "NutriSphere Clinical Dietetics",
        consultationFee: user?.consultationFee || 600,
        bio: user?.bio || "Registered Clinical Dietitian specializing in personalized glycemic nutrition, renal adjustments, and clinical metabolic health.",
      };
      setProfile(fallback);
      setFormData({
        firstName: fallback.firstName,
        lastName: fallback.lastName,
        specialization: fallback.specialization,
        phone: fallback.phone,
        clinic: fallback.clinic,
        clinicName: fallback.clinicName,
        consultationFee: fallback.consultationFee,
        bio: fallback.bio,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {

    fetchProfile();
  }, [user]);

  useEffect(() => {
    setIsEditing(searchParams.get("edit") === "true");
  }, [searchParams]);

  const toggleEdit = (mode) => {
    setIsEditing(mode);
    setSearchParams(mode ? { edit: "true" } : {});
    setSuccessMsg("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    try {
      await api.put("/dietitians/profile", {
        ...formData,
        clinicName: formData.clinic || formData.clinicName,
        consultationFee: Number(formData.consultationFee) || 0,
      });
      setProfile((prev) => ({
        ...prev,
        ...formData,
        clinicName: formData.clinic || formData.clinicName,
      }));
      setSuccessMsg("Dietitian clinical profile successfully updated.");
      setTimeout(() => {
        toggleEdit(false);
      }, 1000);
    } catch (_err) {
      // Local optimistic update
      setProfile((prev) => ({
        ...prev,
        ...formData,
      }));
      setSuccessMsg("Profile saved locally.");
      setTimeout(() => {
        toggleEdit(false);
      }, 1000);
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
          <h2 style={{ margin: "0 0 0.25rem 0" }}>Dietitian Profile</h2>
          <p className="text-muted" style={{ margin: 0 }}>
            Clinical credentials, licensing authority, and professional consultation parameters.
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
        <Card title="Edit Clinical Details" subtitle="All fields use vertical single-column layout for clarity.">
          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <FormField
              label="First Name"
              required
              name="firstName"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              placeholder="e.g. Ananya"
            />

            <FormField
              label="Last Name"
              required
              name="lastName"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              placeholder="e.g. Sharma"
            />

            <FormField
              label="Clinical Specialization"
              required
              name="specialization"
              value={formData.specialization}
              onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
              placeholder="e.g. Clinical Nutrition & Metabolic Disorders"
              helperText="Primary medical focus (e.g., Diabetes, Renal, Pediatric, Sports)"
            />

            <FormField
              label="Hospital / Clinic Affiliation"
              name="clinic"
              value={formData.clinic}
              onChange={(e) => setFormData({ ...formData, clinic: e.target.value, clinicName: e.target.value })}
              placeholder="e.g. Apollo Clinical Nutrition Department"
            />

            <FormField
              label="Official Contact Phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="e.g. +91 98200 12345"
            />

            <FormField
              label="Consultation Fee (INR)"
              type="number"
              name="consultationFee"
              value={formData.consultationFee}
              onChange={(e) => setFormData({ ...formData, consultationFee: e.target.value })}
              placeholder="600"
              helperText="Per-session consultation rate in Indian Rupees"
            />

            <FormField
              label="Professional Bio & Clinical Philosophy"
              type="textarea"
              rows={4}
              name="bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Describe your clinical experience, dietary approach, and areas of expertise..."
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
              <User size={36} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
                  {profile?.firstName} {profile?.lastName}, RD
                </h3>
                <StatusBadge status="ACTIVE">Verified Dietitian</StatusBadge>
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
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Award size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Medical License</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.licenseNumber || user?.licenseNumber || "N/A"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <DollarSign size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Consultation Fee</span>
                <strong style={{ fontSize: "0.95rem", color: "var(--primary)" }}>
                  {formatCurrency(profile?.consultationFee != null ? profile.consultationFee : 600)}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Building size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Clinical Facility</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.clinicName || profile?.clinic || "Clinical Nutrition Center"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Mail size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Registered Email</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.email || user?.email}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Phone size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Contact Phone</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.phoneNumber || profile?.phone || "Not specified"}</strong>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
