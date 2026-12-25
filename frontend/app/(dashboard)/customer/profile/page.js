"use client";

import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import Input from "../../../../src/components/Input";
import Button from "../../../../src/components/Button";
import Badge from "../../../../src/components/Badge";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import {
  User,
  Mail,
  Phone,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Camera,
} from "lucide-react";

export default function CustomerProfile() {
  const { t } = useTranslation();
  const { user, loading: authLoading, updateUser } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [formData, setFormData] = useState({ name: "", phone: "" });
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    if (!authLoading && user) {
      fetchProfile();
    }
  }, [user, authLoading]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/customer/profile/me");
      setProfile(response.data);
      setFormData({
        name: response.data.name || "",
        phone: response.data.phone || "",
      });
    } catch {
      setMessage({ type: "error", text: t("msg_load_profile_error") });
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImageFile(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    const submitData = new FormData();
    submitData.append("name", formData.name);
    submitData.append("phone", formData.phone);
    if (profileImageFile) submitData.append("profileImage", profileImageFile);

    try {
      const response = await api.put("/api/customer/profile", submitData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const updated = response.data.profile;
      setProfile(updated);
      if (updated) {
        updateUser({
          name: updated.name || formData.name,
          profile_image_url: updated.profile_image_url ?? user?.profile_image_url,
        });
      }
      setMessage({ type: "success", text: t("msg_update_profile_success") });
      setTimeout(() => setMessage({ type: "", text: "" }), 3500);
    } catch {
      setMessage({ type: "error", text: t("msg_update_profile_error") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/customer" },
              { label: "Profile" },
            ]}
            title={t("manage_account_title")}
            description={t("manage_account_subtitle")}
          />

          {loading ? (
            <div className="h-80 bg-surface border border-border rounded-2xl flex items-center justify-center">
              <Loader2 className="animate-spin text-secondary" size={28} />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Summary */}
              <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col items-center text-center">
                <div
                  className="relative w-24 h-24 rounded-full cursor-pointer group"
                  onClick={() => document.getElementById("profileImageUpload")?.click()}
                >
                  <div className="w-full h-full rounded-full bg-primary-soft border-2 border-border overflow-hidden flex items-center justify-center text-primary">
                    {previewImage || profile?.profile_image_url || user?.profile_image_url ? (
                      <img
                        src={previewImage || profile?.profile_image_url || user?.profile_image_url}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={36} />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-slate-950/55 rounded-full opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                    <Camera size={18} />
                    <span className="text-[10px] font-semibold mt-0.5">Change</span>
                  </div>
                  <input
                    type="file"
                    id="profileImageUpload"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </div>
                <h2 className="text-lg font-bold font-heading text-foreground mt-4">
                  {formData.name || user?.name}
                </h2>
                <p className="text-xs text-text-muted mt-0.5 break-all">
                  {profile?.email || user?.email}
                </p>
                <Badge variant="accent" className="mt-3">
                  {t("role_customer")}
                </Badge>
              </div>

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                className="lg:col-span-2 bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] space-y-5"
              >
                {message.text && (
                  <div
                    className={`p-3.5 rounded-xl flex items-center gap-2.5 text-sm font-medium border ${
                      message.type === "success"
                        ? "bg-success-soft text-success border-success/20"
                        : "bg-danger-soft text-danger border-danger/20"
                    }`}
                  >
                    {message.type === "success" ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      <AlertCircle size={17} />
                    )}
                    {message.text}
                  </div>
                )}

                <Input
                  label={t("label_full_name")}
                  name="name"
                  icon={User}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder={t("placeholder_full_name")}
                  required
                />

                <Input
                  label={t("label_phone_number")}
                  name="phone"
                  icon={Phone}
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+251 ..."
                  required
                />

                <div className="bg-surface-subtle border border-border rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-text-muted flex items-center gap-1.5 uppercase tracking-wider">
                    <Mail size={13} className="text-secondary" />
                    {t("label_registered_email")}
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {profile?.email || user?.email}
                  </p>
                  <p className="text-xs text-text-muted">{t("desc_email_locked")}</p>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={saving}>
                    <Save size={16} />
                    {saving ? "Saving…" : "Save Changes"}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
