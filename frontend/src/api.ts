const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

export async function listForms(): Promise<string[]> {
  const res = await fetch(`${API_BASE}/forms`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listVersions(formKey: string): Promise<{ version: string }[]> {
  const res = await fetch(`${API_BASE}/forms/${encodeURIComponent(formKey)}/versions`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getSchema(formKey: string, version: string): Promise<any> {
  const res = await fetch(
    `${API_BASE}/forms/${encodeURIComponent(formKey)}/versions/${encodeURIComponent(version)}`
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function saveSchema(formKey: string, schema: any): Promise<{ formKey: string; version: string }> {
  const res = await fetch(`${API_BASE}/forms/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ formKey, schema })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submitAnswers(formKey: string, version: string, answers: any): Promise<{ submissionId: string }> {
  const res = await fetch(`${API_BASE}/submissions/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ formKey, version, answers })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface SubmissionListItem {
  submissionId: string;
  formKey: string;
  version: string;
  submittedAtUtc: string;
}

export async function listSubmissions(): Promise<SubmissionListItem[]> {
  const res = await fetch(`${API_BASE}/submissions`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getSubmission(submissionId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/submissions/${encodeURIComponent(submissionId)}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
