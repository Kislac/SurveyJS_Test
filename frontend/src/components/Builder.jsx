import { useEffect, useMemo, useState } from "react";
import { SurveyCreatorComponent, SurveyCreator } from "survey-creator-react";
import { saveForm } from "../api.js";

const creatorOptions = {
  showLogicTab: true,
  isAutoSave: false,
  showJSONEditorTab: false,
  haveCommercialLicense: false
};

export default function Builder() {
  const [formId, setFormId] = useState("");
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("");

  const creator = useMemo(() => new SurveyCreator(creatorOptions), []);

  useEffect(() => {
    creator.JSON = creator.JSON || { title: "" };
  }, [creator]);

  const handleSave = async () => {
    setStatus("");
    if (!formId.trim()) {
      setStatus("Form ID kötelező.");
      return;
    }

    try {
      const payload = {
        formId: formId.trim(),
        version: version ? Number(version) : undefined,
        title: title || undefined,
        schema: creator.JSON
      };
      const result = await saveForm(payload);
      setStatus(`Mentve: ${result.formId} v${result.version}`);
    } catch (error) {
      setStatus(`Hiba: ${error.message}`);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="field">
          <label>Form ID</label>
          <input
            value={formId}
            onChange={(event) => setFormId(event.target.value)}
            placeholder="pl. onboarding"
          />
        </div>
        <div className="field">
          <label>Verzió (opcionális)</label>
          <input
            value={version}
            onChange={(event) => setVersion(event.target.value)}
            placeholder="pl. 1"
            type="number"
            min="1"
          />
        </div>
        <div className="field">
          <label>Cím</label>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="pl. Ügyfél elégedettség"
          />
        </div>
        <button className="primary" onClick={handleSave}>
          Mentés
        </button>
      </div>
      {status && <div className="status">{status}</div>}
      <div className="builder">
        <SurveyCreatorComponent creator={creator} />
      </div>
    </div>
  );
}
