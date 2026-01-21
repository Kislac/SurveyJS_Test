import React from "react";
import { Link, Route, Routes } from "react-router-dom";
import BuilderPage from "./pages/BuilderPage";
import FillPage from "./pages/FillPage";
import ViewerPage from "./pages/ViewerPage";

export default function App() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 16 }}>
      <header style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>SurveyJS Demo</h2>
        <nav style={{ display: "flex", gap: 10 }}>
          <Link to="/builder">Builder</Link>
          <Link to="/fill">Fill</Link>
          <Link to="/viewer">Viewer</Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<BuilderPage />} />
        <Route path="/builder" element={<BuilderPage />} />
        <Route path="/fill" element={<FillPage />} />
        <Route path="/viewer" element={<ViewerPage />} />
      </Routes>
    </div>
  );
}
