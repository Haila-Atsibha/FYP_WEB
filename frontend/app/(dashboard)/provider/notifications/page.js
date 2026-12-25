"use client";

import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import NotificationsView from "../../../../src/components/NotificationsView";

export default function ProviderNotificationsPage() {
  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <NotificationsView homeHref="/provider" />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
