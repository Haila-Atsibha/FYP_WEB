"use client";

import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ChatWorkspace from "../../../../src/components/ChatWorkspace";

export default function ProviderMessages() {
  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <ChatWorkspace role="provider" />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
