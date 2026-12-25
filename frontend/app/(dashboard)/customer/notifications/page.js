"use client";

import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import NotificationsView from "../../../../src/components/NotificationsView";

export default function CustomerNotificationsPage() {
  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <NotificationsView homeHref="/customer" />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
