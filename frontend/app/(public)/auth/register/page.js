"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  BriefcaseBusiness,
  FileText,
  CheckCircle2,
  UserPlus,
  UploadCloud,
  Camera,
  SwitchCamera,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  User,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import api from "../../../../src/services/api";
import Input from "../../../../src/components/Input";
import PasswordInput from "../../../../src/components/PasswordInput";
import Button from "../../../../src/components/Button";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import PasswordStrengthIndicator from "../../../../src/components/PasswordStrengthIndicator";
import { isStrongPassword } from "../../../../src/utils/passwordValidation";

export default function RegisterPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [categories, setCategories] = useState([]);
  const [selectedCats, setSelectedCats] = useState([]);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState(null);
  const [nationalId, setNationalId] = useState([]);
  const [nationalIdPreviews, setNationalIdPreviews] = useState([]);
  const [verificationSelfie, setSelfie] = useState(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState(null);
  const [educationalDocuments, setEducationalDocuments] = useState([]);
  const [message, setMessage] = useState(null);
  const [aiVerification, setAiVerification] = useState(null);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [redirectSeconds, setRedirectSeconds] = useState(8);
  const [error, setError] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeCamera, setActiveCamera] = useState(null);
  const [selfieCamReady, setSelfieCamReady] = useState(false);
  const [idCamReady, setIdCamReady] = useState(false);
  const [selfieFacingMode, setSelfieFacingMode] = useState("user");
  const [idFacingMode, setIdFacingMode] = useState("environment");

  const videoRef = useRef();
  const streamRef = useRef(null);
  const idVideoRef = useRef();
  const idStreamRef = useRef(null);
  const educationalDocsInputRef = useRef();

  const totalSteps = role === "provider" ? 3 : 2;
  const stepLabels =
    role === "provider"
      ? ["Account", "Identity (KYC)", "Services"]
      : ["Account", "Identity (KYC)"];

  useEffect(() => {
    if (!registrationComplete || !registeredEmail) return;
    setRedirectSeconds(8);
    const interval = setInterval(() => {
      setRedirectSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          window.location.href = `/auth/verify-email?email=${encodeURIComponent(registeredEmail)}`;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [registrationComplete, registeredEmail]);

  useEffect(() => {
    if (role === "provider" && categories.length === 0) {
      api.get("/api/categories", { silent: true }).then((res) => setCategories(res.data || []));
    }
  }, [role, categories.length]);

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((tr) => tr.stop());
      if (idStreamRef.current) idStreamRef.current.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  useEffect(() => {
    if (!profileImage) {
      setProfileImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(profileImage);
    setProfileImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [profileImage]);

  useEffect(() => {
    if (!nationalId || nationalId.length === 0) {
      setNationalIdPreviews([]);
      return;
    }
    const urls = nationalId.map((file) => URL.createObjectURL(file));
    setNationalIdPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [nationalId]);

  useEffect(() => {
    if (activeCamera === "id" && idCamReady && idVideoRef.current && idStreamRef.current) {
      idVideoRef.current.srcObject = idStreamRef.current;
    }
  }, [activeCamera, idCamReady]);

  const stopStream = (ref) => {
    if (ref.current) {
      ref.current.getTracks().forEach((tr) => tr.stop());
      ref.current = null;
    }
  };

  const stopAllCameras = () => {
    stopStream(streamRef);
    stopStream(idStreamRef);
    setSelfieCamReady(false);
    setIdCamReady(false);
    setActiveCamera(null);
  };

  const getCameraErrorMessage = (e) => {
    const n = e?.name;
    if (n === "NotAllowedError" || n === "PermissionDeniedError") {
      return t("auth_camera_permission_denied");
    }
    if (n === "NotFoundError" || n === "DevicesNotFoundError") {
      return t("auth_camera_not_found");
    }
    if (n === "NotReadableError" || n === "TrackStartError") {
      return t("auth_camera_in_use");
    }
    if (n === "SecurityError") {
      return t("auth_camera_security_error");
    }
    return t("auth_camera_start_failed");
  };

  const openCameraStream = async (facingMode) => {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
      });
    } catch (err) {
      if (err?.name === "OverconstrainedError" || err?.name === "NotFoundError") {
        return await navigator.mediaDevices.getUserMedia({ video: true });
      }
      throw err;
    }
  };

  const handleCatToggle = (id) => {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const startCamera = async (mode = selfieFacingMode) => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t("auth_camera_not_supported"));
        return;
      }
      stopStream(idStreamRef);
      setIdCamReady(false);
      setActiveCamera(null);
      stopStream(streamRef);
      setSelfieCamReady(false);

      const stream = await openCameraStream(mode);
      streamRef.current = stream;
      setSelfieFacingMode(mode);
      setSelfieCamReady(true);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (e) {
      setCameraError(getCameraErrorMessage(e));
    }
  };

  const toggleSelfieCamera = () => {
    const nextMode = selfieFacingMode === "user" ? "environment" : "user";
    startCamera(nextMode);
  };

  const startIdCamera = async (mode = idFacingMode) => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t("auth_camera_not_supported"));
        return;
      }
      stopStream(streamRef);
      setSelfieCamReady(false);
      stopStream(idStreamRef);
      setIdCamReady(false);

      const stream = await openCameraStream(mode);
      idStreamRef.current = stream;
      setIdFacingMode(mode);
      setActiveCamera("id");
      setIdCamReady(true);
      if (idVideoRef.current) idVideoRef.current.srcObject = stream;
    } catch (e) {
      setCameraError(getCameraErrorMessage(e));
    }
  };

  const toggleIdCamera = () => {
    const nextMode = idFacingMode === "environment" ? "user" : "environment";
    startIdCamera(nextMode);
  };

  const capturePhoto = () => {
    if (!videoRef.current?.srcObject) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    canvas.toBlob((blob) => {
      const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      setSelfie(file);
      setSelfiePreviewUrl(URL.createObjectURL(blob));
      stopAllCameras();
    }, "image/jpeg");
  };

  const captureIdPhoto = () => {
    if (!idVideoRef.current?.srcObject) return;
    const canvas = document.createElement("canvas");
    canvas.width = idVideoRef.current.videoWidth;
    canvas.height = idVideoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(idVideoRef.current, 0, 0);
    canvas.toBlob((blob) => {
      const file = new File([blob], `national_id_${nationalId.length + 1}.jpg`, {
        type: "image/jpeg",
      });
      setNationalId((prev) => [...prev, file]);
      stopAllCameras();
    }, "image/jpeg");
  };

  const validateStep1 = () => {
    if (!name.trim() || !email.trim()) {
      setError("Please enter your full name and email address.");
      return false;
    }
    if (!isStrongPassword(password)) {
      setError("Please meet all password requirements before continuing.");
      return false;
    }
    if (password !== confirmPassword) {
      setError(t("auth_passwords_mismatch"));
      return false;
    }
    setError(null);
    return true;
  };

  const goNext = () => {
    if (step === 1 && !validateStep1()) return;
    stopAllCameras();
    setError(null);
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const goBack = () => {
    stopAllCameras();
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < totalSteps) {
      goNext();
      return;
    }
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    setError(null);
    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);
    formData.append("password", password);
    formData.append("role", role);
    if (profileImage) formData.append("profileImage", profileImage);
    nationalId.forEach((file) => formData.append("nationalId", file));
    if (verificationSelfie) formData.append("verificationSelfie", verificationSelfie);
    if (role === "provider") {
      selectedCats.forEach((c) => formData.append("categories[]", c));
      educationalDocuments.forEach((doc) => formData.append("educationalDocuments", doc));
    }

    setLoading(true);
    try {
      const res = await api.post("/api/auth/register", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setRegisteredEmail(email);
      setMessage(res.data?.message || t("auth_register_success"));
      setAiVerification(res.data?.ai_verification || null);
      setRegistrationComplete(true);
    } catch (err) {
      setError(err.response?.data?.message || t("auth_register_failed"));
    } finally {
      setLoading(false);
    }
  };

  const getAiStatusStyles = (status) => {
    switch (status) {
      case "matched":
        return {
          box: "bg-success-soft border-success/25 text-success",
          badge: "bg-success/15 text-success border-success/30",
          label: "AI verification passed",
        };
      case "not_matched":
        return {
          box: "bg-danger-soft border-danger/25 text-danger",
          badge: "bg-danger/15 text-danger border-danger/30",
          label: "AI verification failed",
        };
      default:
        return {
          box: "bg-warning-soft border-warning/25 text-warning",
          badge: "bg-warning/15 text-warning border-warning/30",
          label: "Manual review required",
        };
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-2/5 bg-[#0f2a43] text-white flex-col justify-between p-12 sticky top-0 h-screen relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 25%, #14b8a6 0%, transparent 45%), radial-gradient(circle at 80% 75%, #38bdf8 0%, transparent 45%)",
          }}
        />
        <Link href="/" className="relative z-10 flex items-center gap-2.5 w-fit">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-teal-300">
            <BriefcaseBusiness size={20} strokeWidth={2.2} />
          </div>
          <span className="text-2xl font-bold font-heading tracking-tight">
            Quick<span className="text-teal-300">Serve</span>
          </span>
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-4xl font-bold font-heading leading-tight tracking-tight">
            {t("auth_hero_register_title_1")}{" "}
            <span className="text-teal-300">{t("auth_hero_register_title_2")}</span>
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            {t("auth_hero_register_desc")}
          </p>
          <ul className="space-y-3 pt-2">
            {[t("auth_feature_ai"), t("auth_feature_access"), t("auth_feature_premium")].map(
              (feature, i) => (
                <li key={i} className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 size={17} className="text-teal-300 shrink-0" />
                  <span>{feature}</span>
                </li>
              )
            )}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} QuickServe. All rights reserved.
        </p>
      </div>

      {/* Right Wizard Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-xl">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2 mb-6">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <BriefcaseBusiness size={18} />
            </div>
            <span className="text-xl font-bold font-heading text-foreground">
              Quick<span className="text-secondary">Serve</span>
            </span>
          </Link>

          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              {t("auth_register_title")}
            </h2>
            <p className="text-sm text-text-muted mt-1">{t("auth_register_subtitle")}</p>
          </div>

          {!registrationComplete && (
            <div className="flex items-center gap-2 mb-6">
              {stepLabels.map((label, idx) => {
                const sNum = idx + 1;
                const active = step >= sNum;
                const current = step === sNum;
                return (
                  <div key={label} className="flex-1 space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        active ? "bg-secondary" : "bg-border"
                      }`}
                    />
                    <p
                      className={`text-[11px] font-semibold ${
                        current ? "text-foreground" : "text-text-muted"
                      }`}
                    >
                      {sNum}. {label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {error && !registrationComplete && (
            <div className="bg-danger-soft border border-danger/20 text-danger p-3.5 rounded-xl mb-5 text-sm flex items-start gap-2.5">
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {registrationComplete ? (
            <div className="space-y-5">
              <div className="bg-success-soft border border-success/20 text-success p-4 rounded-2xl text-sm flex items-start gap-3">
                <CheckCircle2 size={20} className="shrink-0 mt-0.5" />
                <p className="font-medium">{message}</p>
              </div>

              {aiVerification &&
                (() => {
                  const styles = getAiStatusStyles(aiVerification.status);
                  return (
                    <div className={`rounded-2xl border p-5 space-y-3 ${styles.box}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center">
                          <Sparkles size={17} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                            AI identity check
                          </p>
                          <h3 className="text-base font-bold text-foreground">{styles.label}</h3>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={`text-xs font-semibold capitalize px-2.5 py-1 rounded-full border ${styles.badge}`}>
                          Status: {aiVerification.status?.replace(/_/g, " ") || "unknown"}
                        </span>
                        {aiVerification.score != null && (
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full border bg-surface border-border text-foreground">
                            Match: {Number(aiVerification.score).toFixed(2)}%
                          </span>
                        )}
                      </div>
                      {aiVerification.message && (
                        <p className="text-sm text-text-secondary bg-surface border border-border rounded-xl p-3">
                          {aiVerification.message}
                        </p>
                      )}
                    </div>
                  );
                })()}

              <div className="rounded-xl border border-border bg-surface p-4 text-center text-sm text-text-muted">
                Redirecting to email verification in{" "}
                <strong className="text-foreground">{redirectSeconds}</strong>s…
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => {
                  window.location.href = `/auth/verify-email?email=${encodeURIComponent(registeredEmail)}`;
                }}
              >
                Continue to email verification
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              encType="multipart/form-data"
              className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-[var(--card-shadow)] space-y-6"
            >
              {/* STEP 1: Role & Account */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-base font-bold font-heading text-foreground">
                    <UserPlus size={18} className="text-secondary" />
                    {t("auth_basic_info")}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "customer", label: t("auth_customer"), desc: t("auth_customer_desc"), icon: User },
                      { value: "provider", label: t("auth_provider"), desc: t("auth_provider_desc"), icon: BriefcaseBusiness },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = role === opt.value;
                      return (
                        <button
                          type="button"
                          key={opt.value}
                          onClick={() => setRole(opt.value)}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? "bg-primary-soft border-secondary ring-2 ring-secondary/15"
                              : "bg-background border-border hover:border-border-strong"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Icon size={16} className={active ? "text-secondary" : "text-text-muted"} />
                            <span className="text-sm font-bold text-foreground">{opt.label}</span>
                          </div>
                          <p className="text-[11px] text-text-muted line-clamp-2">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label={t("auth_full_name")}
                      name="name"
                      autoComplete="name"
                      placeholder={t("auth_name_placeholder")}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                    <Input
                      label={t("auth_email")}
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder={t("auth_email_placeholder_reg")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <PasswordInput
                      label={t("auth_password")}
                      name="password"
                      autoComplete="new-password"
                      placeholder={t("auth_password_placeholder")}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <PasswordStrengthIndicator password={password} />
                  </div>

                  <PasswordInput
                    label={t("auth_confirm_password")}
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder={t("auth_password_placeholder")}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              )}

              {/* STEP 2: KYC Identity Verification */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2 text-base font-bold font-heading text-foreground">
                      <ShieldCheck size={18} className="text-secondary" />
                      {t("auth_identity_verification")}
                    </div>
                    <p className="text-xs text-text-muted mt-1">{t("auth_identity_desc")}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-text-secondary">
                        {t("auth_profile_image")}
                      </label>
                      <label
                        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden relative ${
                          profileImagePreview ? "border-secondary/60" : "border-border bg-surface-subtle hover:border-secondary/50"
                        }`}
                      >
                        {profileImagePreview ? (
                          <>
                            <img src={profileImagePreview} alt="Profile preview" className="w-full h-full object-cover absolute inset-0" />
                            <div className="relative z-10 bg-slate-950/60 px-3 py-1 rounded-lg flex items-center gap-1.5 text-white text-xs font-medium">
                              <UploadCloud size={13} /> Change photo
                            </div>
                          </>
                        ) : (
                          <div className="text-center px-3">
                            <UploadCloud className="w-6 h-6 mb-1.5 text-text-muted mx-auto" />
                            <p className="text-xs text-text-muted font-medium">{t("auth_click_upload_photo")}</p>
                          </div>
                        )}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => setProfileImage(e.target.files[0])} />
                      </label>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-text-secondary">
                        {t("auth_national_id")}
                      </label>
                      <label
                        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden relative ${
                          nationalIdPreviews.length > 0 ? "border-secondary/60" : "border-border bg-surface-subtle hover:border-secondary/50"
                        }`}
                      >
                        {nationalIdPreviews.length > 0 ? (
                          <>
                            <div className="absolute inset-0 flex w-full h-full">
                              {nationalIdPreviews.map((url, idx) => (
                                <img key={idx} src={url} alt={`ID ${idx + 1}`} className={`h-full object-cover ${nationalIdPreviews.length === 1 ? "w-full" : "w-1/2"}`} />
                              ))}
                            </div>
                            <span className="relative z-10 bg-slate-950/65 px-2.5 py-1 rounded-lg text-xs text-white font-medium">
                              {nationalId.length} selected
                            </span>
                          </>
                        ) : (
                          <div className="text-center px-3">
                            <FileText className="w-6 h-6 mb-1.5 text-text-muted mx-auto" />
                            <p className="text-xs text-text-muted font-medium">{t("auth_upload_id_front_back")}</p>
                          </div>
                        )}
                        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setNationalId(Array.from(e.target.files))} />
                      </label>

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={async () => {
                            if (activeCamera === "id") {
                              stopAllCameras();
                            } else {
                              stopAllCameras();
                              setActiveCamera("id");
                              await startIdCamera();
                            }
                          }}
                        >
                          <Camera size={14} /> {activeCamera === "id" ? "Close Camera" : "Use Camera"}
                        </Button>
                        {nationalId.length > 0 && (
                          <Button type="button" variant="danger-outline" size="sm" onClick={() => setNationalId([])}>
                            Clear
                          </Button>
                        )}
                      </div>

                      {activeCamera === "id" && (
                        <div className="bg-surface-subtle rounded-xl p-3 border border-border space-y-2">
                          <div className="relative rounded-lg overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
                            <video
                              ref={idVideoRef}
                              className={`w-full h-full object-cover absolute inset-0 ${
                                idFacingMode === "user" ? "scale-x-[-1]" : ""
                              }`}
                              autoPlay
                              playsInline
                              muted
                            />
                            {!idCamReady && <Camera className="w-8 h-8 text-white/30" />}
                            {idCamReady && (
                              <button
                                type="button"
                                onClick={toggleIdCamera}
                                className="absolute top-2 right-2 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/65 hover:bg-slate-950/85 text-white text-xs font-medium backdrop-blur-sm border border-white/15 transition-colors cursor-pointer"
                                title={t("auth_switch_camera")}
                                aria-label={t("auth_switch_camera")}
                              >
                                <SwitchCamera size={14} />
                                <span>
                                  {idFacingMode === "environment"
                                    ? t("auth_back_camera")
                                    : t("auth_front_camera")}
                                </span>
                              </button>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button type="button" size="sm" onClick={captureIdPhoto} disabled={!idCamReady} className="flex-1">
                              Capture ID ({nationalId.length}/2)
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={toggleIdCamera}
                              disabled={!idCamReady}
                              title={t("auth_switch_camera")}
                              aria-label={t("auth_switch_camera")}
                            >
                              <SwitchCamera size={14} />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {role === "provider" && (
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium text-text-secondary">{t("auth_prof_docs")}</label>
                      <label className="flex flex-col items-center justify-center w-full h-22 border-2 border-border border-dashed rounded-xl cursor-pointer bg-surface-subtle hover:border-secondary/50 transition-all">
                        <p className="text-xs text-text-muted font-medium">{t("auth_upload_certs")}</p>
                        {educationalDocuments.length > 0 && (
                          <p className="text-xs text-secondary font-semibold mt-1">
                            {educationalDocuments.length} {t("auth_files_selected")}
                          </p>
                        )}
                        <input type="file" multiple ref={educationalDocsInputRef} className="hidden" onChange={(e) => setEducationalDocuments(Array.from(e.target.files))} />
                      </label>
                    </div>
                  )}

                  {/* Selfie Capture */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-text-secondary">{t("auth_selfie_verif")}</label>
                    <div className="bg-surface-subtle rounded-xl p-3.5 border border-border space-y-3">
                      <div className="flex gap-2">
                        {!selfiePreviewUrl ? (
                          <>
                            <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => startCamera()}>
                              <Camera size={14} /> {t("auth_start_camera")}
                            </Button>
                            <Button type="button" size="sm" className="flex-1" onClick={capturePhoto} disabled={!selfieCamReady}>
                              {t("auth_capture_photo")}
                            </Button>
                            {selfieCamReady && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={toggleSelfieCamera}
                                title={t("auth_switch_camera")}
                                aria-label={t("auth_switch_camera")}
                              >
                                <SwitchCamera size={14} />
                              </Button>
                            )}
                          </>
                        ) : (
                          <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => { setSelfie(null); setSelfiePreviewUrl(null); startCamera(); }}>
                            <Camera size={14} /> Retake Photo
                          </Button>
                        )}
                      </div>

                      <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video border border-border flex items-center justify-center">
                        {selfiePreviewUrl ? (
                          <img src={selfiePreviewUrl} alt="Selfie Preview" className="w-full h-full object-cover absolute inset-0" />
                        ) : (
                          <>
                            <video
                              ref={videoRef}
                              className={`w-full h-full object-cover absolute inset-0 ${
                                selfieFacingMode === "user" ? "scale-x-[-1]" : ""
                              }`}
                              autoPlay
                              playsInline
                              muted
                            />
                            {!selfieCamReady && <Camera className="w-9 h-9 text-white/25" />}
                            {selfieCamReady && (
                              <button
                                type="button"
                                onClick={toggleSelfieCamera}
                                className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/65 hover:bg-slate-950/85 text-white text-xs font-medium backdrop-blur-sm border border-white/15 transition-colors cursor-pointer"
                                title={t("auth_switch_camera")}
                                aria-label={t("auth_switch_camera")}
                              >
                                <SwitchCamera size={14} />
                                <span>
                                  {selfieFacingMode === "environment"
                                    ? t("auth_back_camera")
                                    : t("auth_front_camera")}
                                </span>
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      {verificationSelfie && (
                        <p className="text-xs text-success font-semibold text-center flex items-center justify-center gap-1.5">
                          <CheckCircle2 size={14} /> {t("auth_selfie_success")}
                        </p>
                      )}
                      {cameraError && (
                        <p className="text-xs text-danger font-medium bg-danger-soft py-2 px-3 rounded-lg">
                          {cameraError}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Provider Service Categories */}
              {step === 3 && role === "provider" && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-base font-bold font-heading text-foreground">
                      <BriefcaseBusiness size={18} className="text-secondary" />
                      {t("auth_service_categories")}
                    </div>
                    <p className="text-xs text-text-muted mt-1">{t("auth_select_services")}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                    {categories.map((c) => {
                      const checked = selectedCats.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                            checked
                              ? "border-secondary bg-secondary-soft"
                              : "border-border bg-background hover:border-border-strong"
                          }`}
                        >
                          <input
                            type="checkbox"
                            value={c.id}
                            checked={checked}
                            onChange={() => handleCatToggle(c.id)}
                            className="w-4 h-4 accent-teal-600"
                          />
                          <span className="text-sm font-medium text-foreground">{c.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Wizard Navigation Footer */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                {step > 1 ? (
                  <Button type="button" variant="outline" onClick={goBack}>
                    <ArrowLeft size={15} /> Back
                  </Button>
                ) : (
                  <span />
                )}

                {step < totalSteps ? (
                  <Button type="button" onClick={goNext}>
                    Continue <ArrowRight size={15} />
                  </Button>
                ) : (
                  <Button type="submit" loading={loading}>
                    {loading ? t("auth_registering") : t("auth_complete_register_btn")}
                  </Button>
                )}
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-text-muted">
            {t("auth_already_account")}{" "}
            <Link href="/auth/login" className="text-primary font-semibold hover:text-secondary transition-colors">
              {t("auth_login_here")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
