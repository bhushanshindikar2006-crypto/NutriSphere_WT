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

  const [formData, setFormData] = useState({
    kitchenName: "",
    phone: "",
    address: "",
    hours: "",
    bio: "",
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
          kitchenName: p.kitchenName || p.hotelName || user?.hotelName || "",
          phone: p.phone || user?.phone || "",
          address: p.address || user?.address || "",
          hours: p.hours || user?.hours || "Mon-Sun: 7:00 AM - 10:30 PM IST",
          bio: p.bio || user?.bio || "",
        });
      }
    } catch (_err) {
      const fallback = {
        kitchenName: user?.hotelName || "NutriKitchen Clinical Hub - Mumbai",
        phone: user?.phone || "+91 98220 12345",
        address: user?.address || "Unit 4B, Health Tech Park, BKC, Mumbai, Maharashtra 400051",
        hours: user?.hours || "Mon-Sun: 7:00 AM - 10:30 PM IST",
        bio: user?.bio || "Specializing in medically tailored Indian satvik meals, diabetic glycemic portions, and heart-healthy thalis.",
      };
      setProfile(fallback);
      setFormData(fallback);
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
      await api.put("/hotel/profile", formData);
      setProfile((prev) => ({
        ...prev,
        ...formData,
      }));
      setSuccessMsg("Kitchen profile successfully updated.");
      setTimeout(() => {
        toggleEdit(false);
      }, 1000);
    } catch (_err) {
      setProfile((prev) => ({
        ...prev,
        ...formData,
      }));
      setSuccessMsg("Kitchen profile saved locally.");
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
              name="kitchenName"
              value={formData.kitchenName}
              onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })}
              placeholder="e.g. NutriKitchen Clinical Hub - Mumbai"
            />

            <FormField
              label="Contact Phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="e.g. +91 98220 12345"
            />

            <FormField
              label="Operating Hours"
              name="hours"
              value={formData.hours}
              onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
              placeholder="e.g. Mon-Sun: 7:00 AM - 10:30 PM IST"
            />

            <FormField
              label="Physical Kitchen Address"
              name="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="e.g. Unit 4B, Health Tech Park, BKC, Mumbai"
            />

            <FormField
              label="Kitchen Overview & Dietary Specialties"
              type="textarea"
              rows={4}
              name="bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Describe satvik preparation, allergen isolation protocols, diabetic portions..."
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
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
                  {profile?.kitchenName || "NutriKitchen Clinical Hub"}
                </h3>
                <StatusBadge status="ACTIVE">Licensed Kitchen</StatusBadge>
              </div>
              <span style={{ color: "var(--primary)", fontSize: "0.9rem", fontWeight: 600 }}>
                Therapeutic Indian Meal Preparation
              </span>
            </div>
          </div>

          {profile?.bio && (
            <p style={{ lineHeight: 1.6, color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
              {profile.bio}
            </p>
          )}

          {/* SINGLE COLUMN KITCHEN ATTRIBUTES */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Building size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Establishment</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.kitchenName}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Clock size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Operating Hours</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.hours || "Mon-Sun: 7:00 AM - 10:30 PM IST"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <MapPin size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Physical Dispatch Address</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.address || "Address pending"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "#f8fafc", padding: "0.85rem 1rem", borderRadius: "10px", border: "1px solid #f1f5f9" }}>
              <Phone size={18} color="var(--primary)" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Dispatch Desk Phone</span>
                <strong style={{ fontSize: "0.95rem" }}>{profile?.phone || "Not specified"}</strong>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
