import React, { useEffect, useMemo, useRef, useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/defaultV2.min.css";
import { getSchema, getSubmission, listSubmissions, SubmissionListItem } from "../api";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export default function ViewerPage() {
  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [submissionData, setSubmissionData] = useState<any | null>(null);
  const [schema, setSchema] = useState<any | null>(null);
  const surveyContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const subs = await listSubmissions().catch(() => []);
      setSubmissions(subs);
    })();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setSubmissionData(null);
      setSchema(null);
      return;
    }
    (async () => {
      try {
        const data = await getSubmission(selectedId);
        setSubmissionData(data);

        // Load the form schema to render it
        const formSchema = await getSchema(data.formKey, data.version);
        setSchema(formSchema);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [selectedId]);

  const model = useMemo(() => {
    if (!schema || !submissionData) return null;
    const { _metadata, ...cleanSchema } = schema;
    const m = new Model(cleanSchema);
    m.data = submissionData.answers;
    m.mode = "display"; // Read-only mode
    return m;
  }, [schema, submissionData]);

  async function exportToPDF() {
    if (!surveyContainerRef.current || !submissionData) return;
    
    try {
      const element = surveyContainerRef.current;
      
      // Capture the HTML as canvas
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      // Calculate PDF dimensions
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      let position = 0;
      
      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      // Add additional pages if needed
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const fileName = `${submissionData.formKey}_${submissionData.version}_${submissionData.submissionId.substring(0, 8)}.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error('PDF export error:', error);
      alert('Error exporting PDF. Please try again.');
    }
  }

  return (
    <div>
      <h3>Viewer - Submitted Forms</h3>

      <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
        <div style={{ flex: "0 0 300px" }}>
          <h4>Submissions</h4>
          <div style={{ border: "1px solid #ccc", borderRadius: 4, maxHeight: "calc(100vh - 200px)", overflowY: "auto" }}>
            {submissions.length === 0 && <div style={{ padding: 16, color: "#999" }}>No submissions yet</div>}
            {submissions.map((sub) => (
              <div
                key={sub.submissionId}
                onClick={() => setSelectedId(sub.submissionId)}
                style={{
                  padding: 12,
                  cursor: "pointer",
                  borderBottom: "1px solid #eee",
                  backgroundColor: selectedId === sub.submissionId ? "#e3f2fd" : "transparent"
                }}
              >
                <div style={{ fontWeight: "bold" }}>{sub.formKey}</div>
                <div style={{ fontSize: "0.85em", color: "#666" }}>
                  {sub.version} • {new Date(sub.submittedAtUtc).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1 }}>
          {!submissionData && <div style={{ padding: 16, color: "#999" }}>Select a submission to view</div>}
          {model && (
            <div>
              <div style={{ marginBottom: 8, padding: 8, backgroundColor: "#f5f5f5", borderRadius: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>Form:</strong> {submissionData.formKey} <strong>Version:</strong> {submissionData.version}
                  <br />
                  <strong>Submitted:</strong> {new Date(submissionData.submittedAtUtc).toLocaleString()}
                  <br />
                  <strong>ID:</strong> {submissionData.submissionId}
                </div>
                <button 
                  onClick={exportToPDF}
                  style={{ 
                    padding: "8px 16px", 
                    backgroundColor: "#1976d2", 
                    color: "white", 
                    border: "none", 
                    borderRadius: 4, 
                    cursor: "pointer",
                    fontWeight: "bold"
                  }}
                >
                  📄 Export to PDF
                </button>
              </div>
              <div ref={surveyContainerRef}>
                <Survey model={model} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
