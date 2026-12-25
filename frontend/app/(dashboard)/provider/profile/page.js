"use client";

import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import Input, { Textarea } from "../../../../src/components/Input";
import Button from "../../../../src/components/Button";
import Badge from "../../../../src/components/Badge";
import api from "../../../../src/services/api";
import {
  User,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CreditCard,
  Zap,
  Star,
  Calendar,
  Trash2,
  Plus,
  Camera,
} from "lucide-react";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function ProviderProfile() {
  const { t } = useTranslation();
  const { user, loading: authLoading, updateUser } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [formData, setFormData] = useState({ name: "", bio: "", phone: "" });
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [newUnavailableDate, setNewUnavailableDate] = useState("");
  const [loadingDates, setLoadingDates] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      fetchProfile();
      fetchUnavailability();
    }
  }, [user, authLoading]);

  const fetchUnavailability = async () => {
    try {
      const res = await api.get("/api/providers/me/unavailability");
      setUnavailableDates(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDates(false);
    }
  };

  const handleAddUnavailability = async () => {
    if (!newUnavailableDate) return;
    try {
      const res = await api.post("/api/providers/profile/unavailability", {
        date: newUnavailableDate,
      });
      setUnavailableDates([...unavailableDates, res.data]);
      setNewUnavailableDate("");
      setMessage({ type: "success", text: "Date marked as unavailable." });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch {
      setMessage({ type: "error", text: "Failed to add date." });
    }
  };

  const handleRemoveUnavailability = async (id) => {
    try {
      await api.delete(`/api/providers/profile/unavailability/${id}`);
      setUnavailableDates(unavailableDates.filter((d) => d.id !== id));
      setMessage({ type: "success", text: "Date availability restored." });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch {
      setMessage({ type: "error", text: "Failed to remove date." });
    }
  };

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/providers/profile/me");
      setProfile(response.data);
      setFormData({
        name: response.data.name || "",
        bio: response.data.bio || "",
        phone: response.data.phone || "",
      });
    } catch {
      setMessage({ type: "error", text: t("provider_profile_load_error") });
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
    submitData.append("bio", formData.bio);
    if (profileImageFile) submitData.append("profileImage", profileImageFile);

    try {
      const response = await api.put("/api/providers/profile", submitData, {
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
      setMessage({ type: "success", text: t("provider_profile_update_success") });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch {
      setMessage({ type: "error", text: t("provider_profile_update_error") });
    } finally {
      setSaving(false);
    }
  };

  const handleSubscribe = async () => {
    setSubscribing(true);
    try {
      const response = await api.post("/api/payments/subscribe", {
        plan: "premium",
        amount: 200,
      });
      const checkoutUrl =
        response.data?.checkout_url || response.data?.data?.checkout_url;
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        setMessage({
          type: "error",
          text: t("provider_profile_payment_init_error"),
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: t("provider_profile_payment_connect_error"),
      });
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="max-w-5xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/provider" },
              { label: "Profile & Availability" },
            ]}
            title={t("provider_profile_title")}
            description={t("provider_profile_desc")}
          />

          {loading ? (
            <div className="h-80 bg-surface border border-border rounded-2xl flex items-center justify-center">
              <Loader2 className="animate-spin text-secondary" size={28} />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Left Sidebar */}
              <div className="space-y-5">
                {/* Identity Card */}
                <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col items-center text-center">
                  <div
                    className="relative w-24 h-24 rounded-full cursor-pointer group"
                    onClick={() =>
                      document.getElementById("providerProfileImageUpload")?.click()
                    }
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
                      id="providerProfileImageUpload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </div>
                  <h2 className="text-lg font-bold font-heading text-foreground mt-4">
                    {formData.name || user?.name}
                  </h2>
                  <div className="flex items-center gap-1.5 mt-2 text-sm">
                    <Star size={14} className="text-amber-500 fill-amber-500" />
                    <span className="font-bold text-foreground">
                      {profile?.average_rating
                        ? Number(profile.average_rating).toFixed(1)
                        : "New"}
                    </span>
                    <span className="text-text-muted text-xs">
                      {t("provider_profile_rating")}
                    </span>
                  </div>
                </div>

                {/* Verification Status */}
                <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    {t("provider_profile_verification_status")}
                  </p>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        profile?.is_verified
                          ? "bg-success-soft text-success"
                          : "bg-warning-soft text-warning"
                      }`}
                    >
                      {profile?.is_verified ? (
                        <ShieldCheck size={20} />
                      ) : (
                        <AlertCircle size={20} />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {profile?.is_verified
                          ? t("provider_profile_verified_professional")
                          : t("provider_profile_verification_pending")}
                      </p>
                      <p className="text-xs text-text-muted">
                        {t("provider_profile_official_status")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Subscription */}
                <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                    <CreditCard size={13} className="text-secondary" />
                    {t("provider_profile_premium_subscription")}
                  </p>
                  <p className="text-sm text-text-secondary">
                    {t("provider_profile_boost_desc")}
                  </p>
                  {profile?.subscription_status === "active" ? (
                    <div className="bg-success-soft border border-success/20 text-success p-3.5 rounded-xl flex items-start gap-2.5 text-xs">
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">{t("provider_profile_active_premium_plan")}</p>
                        {(profile.subscription_expiry || profile.subscription_end) && (
                          <p className="mt-0.5 opacity-85">
                            {t("provider_profile_valid_until")}{" "}
                            {new Date(
                              profile.subscription_expiry || profile.subscription_end
                            ).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <Button
                      onClick={handleSubscribe}
                      loading={subscribing}
                      variant="accent"
                      className="w-full"
                    >
                      <Zap size={16} />
                      {subscribing
                        ? t("provider_profile_initializing")
                        : t("provider_profile_upgrade_button")}
                    </Button>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-2 space-y-6">
                <form
                  onSubmit={handleSubmit}
                  className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] space-y-5"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label={t("provider_profile_full_name")}
                      name="name"
                      icon={User}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={t("provider_profile_full_name_placeholder")}
                      required
                    />
                    <Input
                      label={t("provider_profile_phone_number")}
                      name="phone"
                      icon={Phone}
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder={t("provider_profile_phone_placeholder")}
                      required
                    />
                  </div>

                  <Textarea
                    label={t("provider_profile_bio")}
                    name="bio"
                    rows={4}
                    value={formData.bio}
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                    placeholder={t("provider_profile_bio_placeholder")}
                    required
                  />

                  <div className="bg-surface-subtle border border-border rounded-xl p-4 space-y-1">
                    <p className="text-xs font-semibold text-text-muted flex items-center gap-1.5 uppercase tracking-wider">
                      <Mail size={13} className="text-secondary" />
                      {t("provider_profile_registered_email")}
                    </p>
                    <p className="text-sm font-semibold text-foreground">
                      {profile?.email || user?.email}
                    </p>
                    <p className="text-xs text-text-muted">
                      {t("provider_profile_email_security_notice")}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" loading={saving}>
                      <Save size={16} />
                      {saving ? "Saving…" : t("provider_profile_save_settings")}
                    </Button>
                  </div>
                </form>

                {/* Availability Manager */}
                <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] space-y-5">
                  <div>
                    <h2 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                      <Calendar className="text-secondary" size={18} />
                      Manage Availability
                    </h2>
                    <p className="text-sm text-text-muted mt-1">
                      Block dates when you are unavailable to accept new bookings.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="date"
                      value={newUnavailableDate}
                      onChange={(e) => setNewUnavailableDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      className="flex-1 bg-background border border-border rounded-xl py-2.5 px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                    />
                    <Button
                      type="button"
                      onClick={handleAddUnavailability}
                      disabled={!newUnavailableDate}
                    >
                      <Plus size={16} /> Block Date
                    </Button>
                  </div>

                  {loadingDates ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="animate-spin text-text-muted" size={20} />
                    </div>
                  ) : unavailableDates.length > 0 ? (
                    <div className="space-y-2">
                      {unavailableDates.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between bg-surface-subtle border border-border px-4 py-3 rounded-xl"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-danger-soft text-danger rounded-lg flex items-center justify-center">
                              <Calendar size={15} />
                            </div>
                            <span className="text-sm font-semibold text-foreground">
                              {new Date(d.date).toLocaleDateString(undefined, {
                                weekday: "short",
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                            <Badge variant="danger">Unavailable</Badge>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveUnavailability(d.id)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                            aria-label="Remove blocked date"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-sm text-text-muted py-6 bg-surface-subtle rounded-xl border border-dashed border-border">
                      You are currently available every day.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
