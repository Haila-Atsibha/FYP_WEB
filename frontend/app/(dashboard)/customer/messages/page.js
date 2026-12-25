"use client";

import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ChatWorkspace from "../../../../src/components/ChatWorkspace";

export default function CustomerMessages() {
  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <ChatWorkspace role="customer" />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
