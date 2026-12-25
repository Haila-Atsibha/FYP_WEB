"use client";

import React, { useState, useEffect } from "react";
import { Plus, Search, Edit2, Trash2, AlertCircle } from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import Button from "../../../../src/components/Button";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import Modal from "../../../../src/components/Modal";
import ConfirmDialog from "../../../../src/components/ConfirmDialog";
import Input, { Textarea } from "../../../../src/components/Input";
import api from "../../../../src/services/api";
import { useToast } from "../../../../src/context/ToastContext";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function AdminCategories() {
  const { t } = useTranslation();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [currentCategory, setCurrentCategory] = useState({ name: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/categories");
      setCategories(res.data || []);
    } catch {
      setError("Failed to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAddClick = () => {
    setModalMode("add");
    setCurrentCategory({ name: "", description: "" });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleEditClick = (category) => {
    setModalMode("edit");
    setCurrentCategory(category);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/api/categories/${deleteId}`);
      showToast("Category deleted successfully.", "success");
      setDeleteId(null);
      fetchCategories();
    } catch (err) {
      showToast(err.response?.data?.message || t("admin_categories_delete_fail"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      if (modalMode === "add") {
        await api.post("/api/categories", currentCategory);
        showToast("Category created.", "success");
      } else {
        await api.put(`/api/categories/${currentCategory.id}`, currentCategory);
        showToast("Category updated.", "success");
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      setFormError(err.response?.data?.message || t("admin_categories_save_fail"));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cat.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      header: t("admin_categories_col_name"),
      render: (row) => <span className="font-semibold text-foreground">{row.name}</span>,
    },
    {
      header: t("admin_categories_col_desc"),
      render: (row) => (
        <p className="max-w-lg text-sm text-text-muted">
          {row.description || t("admin_categories_no_desc")}
        </p>
      ),
    },
    {
      header: t("admin_categories_col_actions"),
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleEditClick(row)}
            className="p-2 hover:bg-primary-soft text-primary rounded-lg transition-colors cursor-pointer"
            title={t("admin_categories_edit_title")}
          >
            <Edit2 size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteId(row.id)}
            className="p-2 hover:bg-danger-soft text-danger rounded-lg transition-colors cursor-pointer"
            title={t("admin_categories_delete_title")}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Categories" },
            ]}
            title={t("admin_categories_title")}
            description={t("admin_categories_desc")}
            actions={
              <Button onClick={handleAddClick}>
                <Plus size={16} />
                {t("admin_categories_add_btn")}
              </Button>
            }
          />

          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
            <div className="relative max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t("admin_categories_search_placeholder")}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-[var(--card-shadow)]">
            {error ? (
              <div className="p-10">
                <EmptyState
                  icon={AlertCircle}
                  title="Error loading categories"
                  description={error}
                  action={<Button onClick={fetchCategories}>{t("admin_retry")}</Button>}
                />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={columns}
                data={filteredCategories}
                emptyMessage={t("admin_categories_no_found")}
              />
            )}
          </div>
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={
            modalMode === "add"
              ? t("admin_categories_create_title")
              : t("admin_categories_edit_title")
          }
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-danger-soft border border-danger/20 text-danger rounded-xl text-sm flex items-center gap-2">
                <AlertCircle size={15} />
                {formError}
              </div>
            )}
            <Input
              label={t("admin_categories_name_label")}
              placeholder={t("admin_categories_name_placeholder")}
              value={currentCategory.name}
              onChange={(e) =>
                setCurrentCategory({ ...currentCategory, name: e.target.value })
              }
              required
            />
            <Textarea
              label={t("admin_categories_desc_label")}
              placeholder={t("admin_categories_desc_placeholder")}
              value={currentCategory.description || ""}
              onChange={(e) =>
                setCurrentCategory({ ...currentCategory, description: e.target.value })
              }
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                {t("btn_cancel")}
              </Button>
              <Button type="submit" loading={submitting}>
                {modalMode === "add"
                  ? t("admin_categories_create_btn")
                  : t("btn_save_changes")}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={!!deleteId}
          onClose={() => setDeleteId(null)}
          onConfirm={handleConfirmDelete}
          loading={deleting}
          title="Delete category?"
          description={t("admin_categories_delete_confirm")}
          confirmLabel="Delete Category"
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
