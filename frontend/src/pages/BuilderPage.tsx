import React, { useEffect, useMemo, useState } from "react";
import { SurveyCreator, SurveyCreatorComponent } from "survey-creator-react";
import "survey-core/defaultV2.min.css";
import "survey-creator-core/survey-creator-core.min.css";
import { getSchema, listForms, listVersions, saveSchema } from "../api";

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
  const [formKey, setFormKey] = useState("");
  const [status, setStatus] = useState<string>("");
  const [forms, setForms] = useState<string[]>([]);
  const [selectedForm, setSelectedForm] = useState<string>("");
  const [versions, setVersions] = useState<{ version: string }[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string>("");

  const creator = useMemo(() => {
    const c = new SurveyCreator({
      showLogicTab: true,
      isAutoSave: false,
      showLicenseTab: false
    });
    c.JSON = DEFAULT_FORM;
    return c;
  }, []);

  useEffect(() => {
    (async () => {
      const f = await listForms().catch(() => []);
      setForms(f);
    })();
  }, []);

  async function onFormSelected(formName: string) {
    setSelectedForm(formName);
    setSelectedVersion("");
    if (!formName) {
      setVersions([]);
      return;
    }
    const v = await listVersions(formName).catch(() => []);
    setVersions(v);
  }

  async function onLoadVersion() {
    if (!selectedForm || !selectedVersion) return;
    setStatus("");
    try {
      const schema = await getSchema(selectedForm, selectedVersion);
      const { _metadata, ...cleanSchema } = schema;
      creator.JSON = cleanSchema;
      setFormKey(selectedForm);
      setStatus(`Loaded: ${selectedForm} ${selectedVersion}`);
    } catch (e: any) {
      setStatus(`Error loading: ${e.message || String(e)}`);
    }
  }

  function onNewForm() {
    creator.JSON = DEFAULT_FORM;
    setStatus("New form created");
  }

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

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Form key (new):
          <input
            value={formKey}
            onChange={(e) => setFormKey(e.target.value)}
            placeholder="Enter new form name"
            style={{ width: 200 }}
          />
        </label>

        <span style={{ borderLeft: "1px solid #ccc", height: "24px" }} />
        
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Or load existing:
          <select value={selectedForm} onChange={(e) => onFormSelected(e.target.value)} style={{ width: 150 }}>
            <option value="">-- Select Form --</option>
            {forms.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </label>
        
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Version:
          <select value={selectedVersion} onChange={(e) => setSelectedVersion(e.target.value)} disabled={!selectedForm} style={{ width: 100 }}>
            <option value="">-- Select --</option>
            {versions.map((v) => (
              <option key={v.version} value={v.version}>{v.version}</option>
            ))}
          </select>
        </label>
        <button onClick={onLoadVersion} disabled={!selectedForm || !selectedVersion}>Load</button>

        <span style={{ borderLeft: "1px solid #ccc", height: "24px" }} />
        <button onClick={onNewForm}>New Form</button>

        <span style={{ borderLeft: "1px solid #ccc", height: "24px" }} />
        <button onClick={onSaveNewVersion} style={{ fontWeight: "bold" }}>Save new version</button>
        
        <span style={{ fontSize: "0.9em", color: status.includes("Error") ? "red" : "green" }}>{status}</span>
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
