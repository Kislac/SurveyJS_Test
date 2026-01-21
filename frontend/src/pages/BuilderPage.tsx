import React, { useMemo, useState } from "react";
import { SurveyCreator, SurveyCreatorComponent } from "survey-creator-react";
import "survey-core/defaultV2.min.css";
import "survey-creator-core/survey-creator-core.min.css";
import { saveSchema } from "../api";

const DEFAULT_FORM = {
  title: "New form",
  pages: [
    {
      name: "page1",
      elements: [{ type: "text", name: "name", title: "Name" }]
    }
  ]
};

export default function BuilderPage() {
  const [formKey, setFormKey] = useState("site-survey-checklist");
  const [status, setStatus] = useState<string>("");

  const creator = useMemo(() => {
    const c = new SurveyCreator({
      showLogicTab: true,
      isAutoSave: false,
      showLicenseTab: false
    });
    c.JSON = DEFAULT_FORM;
    return c;
  }, []);

  async function onSaveNewVersion() {
    setStatus("");
    try {
      const schema = creator.JSON;
      const res = await saveSchema(formKey.trim(), schema);
      setStatus(`Saved: ${res.formKey} version=${res.version}`);
    } catch (e: any) {
      setStatus(`Error: ${e.message || String(e)}`);
    }
  }

  return (
    <div>
      <h3>Builder</h3>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Form key:
          <input
            value={formKey}
            onChange={(e) => setFormKey(e.target.value)}
            style={{ width: 320 }}
          />
        </label>
        <button onClick={onSaveNewVersion}>Save new version</button>
        <span>{status}</span>
      </div>

      <div style={{ height: "calc(100vh - 180px)", minHeight: "600px" }}>
        <SurveyCreatorComponent creator={creator} />
      </div>

      <style>{`
        .svc-creator__banner { display: none !important; }
      `}</style>
    </div>
  );
}
