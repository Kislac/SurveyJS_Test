import React, { useEffect, useMemo, useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/defaultV2.min.css";
import { getSchema, listForms, listVersions, submitAnswers } from "../api";

export default function FillPage() {
  const [forms, setForms] = useState<string[]>([]);
  const [formKey, setFormKey] = useState<string>("");
  const [versions, setVersions] = useState<{ version: string }[]>([]);
  const [version, setVersion] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const [schema, setSchema] = useState<any | null>(null);

  useEffect(() => {
    (async () => {
      const f = await listForms().catch(() => []);
      setForms(f);
      if (f.length > 0) setFormKey(f[0]);
    })();
  }, []);

  useEffect(() => {
    if (!formKey) return;
    (async () => {
      setStatus("");
      const v = await listVersions(formKey).catch(() => []);
      setVersions(v);
      if (v.length > 0) setVersion(v[0].version);
      else setVersion("");
    })();
  }, [formKey]);

  useEffect(() => {
    if (!formKey || !version) {
      setSchema(null);
      return;
    }
    (async () => {
      setStatus("");
      const s = await getSchema(formKey, version);
      setSchema(s);
    })();
  }, [formKey, version]);

  const model = useMemo(() => {
    if (!schema) return null;
    // Remove metadata before rendering to avoid conflicts
    const { _metadata, ...cleanSchema } = schema;
    return new Model(cleanSchema);
  }, [schema]);

  useEffect(() => {
    if (!model) return;
    model.onComplete.add(async (sender) => {
      setStatus("");
      try {
        const res = await submitAnswers(formKey, version, sender.data);
        setStatus(`Submitted: ${res.submissionId}`);
      } catch (e: any) {
        setStatus(`Error: ${e.message || String(e)}`);
      }
    });
  }, [model, formKey, version]);

  return (
    <div>
      <h3>Fill</h3>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Form:
          <select value={formKey} onChange={(e) => setFormKey(e.target.value)}>
            {forms.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Version:
          <select value={version} onChange={(e) => setVersion(e.target.value)} disabled={!versions.length}>
            {versions.map((v) => (
              <option key={v.version} value={v.version}>{v.version}</option>
            ))}
          </select>
        </label>

        {schema?._metadata && (
          <span style={{ fontSize: "0.9em", color: "#666" }}>
            Created: {new Date(schema._metadata.createdAt).toLocaleString()}
          </span>
        )}

        <span>{status}</span>
      </div>

      {!schema && <div>No schema selected yet. Create one in Builder and save a version.</div>}
      {model && <Survey model={model} />}
    </div>
  );
}
