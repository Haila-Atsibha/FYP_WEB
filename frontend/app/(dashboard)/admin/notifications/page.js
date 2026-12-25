"use client";

import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import NotificationsView from "../../../../src/components/NotificationsView";

export default function AdminNotificationsPage() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <NotificationsView homeHref="/admin" />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
