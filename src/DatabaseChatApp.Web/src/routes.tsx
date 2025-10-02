import { Routes, Route, Navigate } from "react-router-dom";
import { ChatPage } from "./screens/ChatPage";
import { DataSourcesPage } from "./screens/DataSourcesPage";
import { SettingsPage } from "./screens/SettingsPage";
import { LearningModePage } from "./screens/LearningModePage";

export const AppRoutes = () => (
  <Routes>
    <Route path="/chat" element={<ChatPage />} />
    <Route path="/data-sources" element={<DataSourcesPage />} />
    <Route path="/settings" element={<SettingsPage />} />
    <Route path="/learning" element={<LearningModePage />} />
    <Route path="*" element={<Navigate to="/chat" replace />} />
  </Routes>
);
