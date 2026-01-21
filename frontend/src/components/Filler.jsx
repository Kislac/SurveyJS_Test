import { useEffect, useMemo, useState } from "react";
import { Survey } from "survey-react-ui";
import { Model } from "survey-core";
import { getForm, listForms, saveResponse } from "../api.js";

export default function Filler() {
  const [forms, setForms] = useState([]);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [selectedVersion, setSelectedVersion] = useState("");
  const [schema, setSchema] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    listForms()
      .then((data) => {
        setForms(data);
        if (data.length > 0) {
          setSelectedFormId(data[0].formId);
          setSelectedVersion(String(data[0].versions.at(-1) ?? ""));
        }
      })
      .catch((error) => setStatus(`Hiba: ${error.message}`));
  }, []);

  useEffect(() => {
    if (!selectedFormId || !selectedVersion) {
      setSchema(null);
      return;
    }
    setStatus("");
    getForm(selectedFormId, selectedVersion)
      .then((data) => setSchema(data.schema))
      .catch((error) => setStatus(`Hiba: ${error.message}`));
  }, [selectedFormId, selectedVersion]);

  const surveyModel = useMemo(() => {
    if (!schema) {
      return null;
    }
    return new Model(schema);
  }, [schema]);

  const handleComplete = async (sender) => {
    setStatus("");
    try {
      await saveResponse(selectedFormId, Number(selectedVersion), sender.data);
      setStatus("Válasz mentve.");
    } catch (error) {
      setStatus(`Hiba: ${error.message}`);
    }
  };

  const selectedForm = forms.find((form) => form.formId === selectedFormId);

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="field">
          <label>Form</label>
          <select
            value={selectedFormId}
            onChange={(event) => {
              const value = event.target.value;
              setSelectedFormId(value);
              const form = forms.find((item) => item.formId === value);
              setSelectedVersion(String(form?.versions.at(-1) ?? ""));
            }}
          >
            {forms.map((form) => (
              <option key={form.formId} value={form.formId}>
                {form.title ? `${form.title} (${form.formId})` : form.formId}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Verzió</label>
          <select
            value={selectedVersion}
            onChange={(event) => setSelectedVersion(event.target.value)}
          >
            {(selectedForm?.versions ?? []).map((version) => (
              <option key={version} value={version}>
                v{version}
              </option>
            ))}
          </select>
        </div>
      </div>
      {status && <div className="status">{status}</div>}
      <div className="builder">
        {surveyModel ? (
          <Survey model={surveyModel} onComplete={handleComplete} />
        ) : (
          <div className="empty">Nincs kiválasztott form.</div>
        )}
      </div>
    </div>
  );
}
