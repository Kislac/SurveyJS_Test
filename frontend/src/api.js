const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }
  return response.json();
}

export function listForms() {
  return request("/forms");
}

export function getForm(formId, version) {
  return request(`/forms/${encodeURIComponent(formId)}/${version}`);
}

export function saveForm(payload) {
  return request("/forms", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function saveResponse(formId, version, data) {
  return request(`/forms/${encodeURIComponent(formId)}/${version}/responses`, {
    method: "POST",
    body: JSON.stringify({ data })
  });
}
