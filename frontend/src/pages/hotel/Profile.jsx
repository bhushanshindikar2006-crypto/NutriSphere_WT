import { useContext, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { 
  Utensils, 
  MapPin, 
  Clock, 
  Phone, 
  Edit3, 
  Save, 
  X, 
  CheckCircle2, 
  Building 
} from "lucide-react";

import api from "../../services/api";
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
    hotelName: "",
    phoneNumber: "",
    hotelAddress: "",
    cuisineType: "",
    description: "",
  });

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/hotel/profile");
      const p = res.data?.data || res.data;
      if (p) {
        setProfile(p);
        setFormData({
          hotelName: p.hotelName || "",
          phoneNumber: p.phoneNumber || "",
          hotelAddress: p.hotelAddress || "",
          cuisineType: p.cuisineType || "",
          description: p.description || "",
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load kitchen profile.");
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
    setSaveError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setSaveError("");
    try {
      const res = await api.put("/hotel/profile", formData);
      const updated = res.data?.data || res.data;
      if (updated) {
        setProfile(updated);
      } else {
        setProfile((prev) => ({
          ...prev,
          ...formData,
        }));
      }
      setSuccessMsg("Kitchen profile successfully updated.");
      setTimeout(() => {
        toggleEdit(false);
      }, 800);
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to save kitchen profile changes.");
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
          <h2 style={{ margin: "0 0 0.25rem 0" }}>Kitchen Profile</h2>
          <p className="text-muted" style={{ margin: 0 }}>
            Nutritional culinary operations, establishment address, and dispatch logistics.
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
        <Card title="Edit Kitchen Details" subtitle="All fields use vertical single-column layout for clarity.">
          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <FormField
              label="Establishment / Kitchen Name"
              required
              name="hotelName"
              value={formData.hotelName}
              onChange={(e) => setFormData({ ...formData, hotelName: e.target.value })}
              placeholder="Enter kitchen name"
            />

            <FormField
              label="Contact Phone"
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              placeholder="Enter contact phone number"
            />

            <FormField
              label="Cuisine Type & Specialty"
              name="cuisineType"
              value={formData.cuisineType}
              onChange={(e) => setFormData({ ...formData, cuisineType: e.target.value })}
              placeholder="e.g. Therapeutic Indian Vegetarian"
            />

            <FormField
              label="Physical Kitchen Address"
              name="hotelAddress"
              value={formData.hotelAddress}
              onChange={(e) => setFormData({ ...formData, hotelAddress: e.target.value })}
              placeholder="Enter complete kitchen dispatch address"
            />

            <FormField
              label="Kitchen Overview & Dietary Protocols"
              type="textarea"
              rows={4}
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe preparation protocols, allergen isolation, and clinical meal focus..."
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
              <Utensils size={36} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
                  {profile?.hotelName || "Kitchen Profile"}
                </h3>
                <StatusBadge status={profile?.verificationStatus || (profile?.active ? "ACTIVE" : "PENDING")}>
                  {profile?.verificationStatus || (profile?.active ? "Active" : "Pending Verification")}
                </StatusBadge>
              </div>
              <span style={{ color: "var(--primary)", fontSize: "0.9rem", fontWeight: 600 }}>
                {profile?.cuisineType || "Cuisine specialty not specified"}
              </span>
            </div>
          </div>

          {profile?.description && (
            <p style={{ lineHeight: 1.6, color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
              {profile.description}
            </p>
          )}

          {/* SINGLE COLUMN KITCHEN ATTRIBUTES */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Building size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Establishment & License</span>
                <strong style={{ fontSize: "0.95rem" }}>
                  {profile?.hotelName || "Not specified"}
                  {profile?.licenseNumber ? ` (${profile.licenseNumber})` : ""}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Clock size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Cuisine Specialty</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.cuisineType || "Not specified"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <MapPin size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Physical Dispatch Address</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.hotelAddress || "Address pending"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "var(--ns-surface-alt)", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid var(--ns-border-subtle)" }}>
              <Phone size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Dispatch Desk Phone</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.phoneNumber || "Not specified"}</strong>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
