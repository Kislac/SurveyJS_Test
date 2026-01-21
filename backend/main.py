from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
FORMS_DIR = DATA_DIR / "forms"
RESPONSES_DIR = DATA_DIR / "responses"


class FormSaveRequest(BaseModel):
    formId: str = Field(min_length=1)
    version: int | None = Field(default=None, ge=1)
    title: str | None = None
    schema: dict[str, Any]


class FormSummary(BaseModel):
    formId: str
    title: str | None
    versions: list[int]


class ResponseSaveRequest(BaseModel):
    data: dict[str, Any]


app = FastAPI(title="SurveyJS Storage API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def ensure_dirs() -> None:
    FORMS_DIR.mkdir(parents=True, exist_ok=True)
    RESPONSES_DIR.mkdir(parents=True, exist_ok=True)


def form_file_path(form_id: str, version: int) -> Path:
    safe_form_id = form_id.replace("/", "_").replace("\\", "_")
    return FORMS_DIR / f"{safe_form_id}__v{version}.json"


def list_form_files() -> list[Path]:
    ensure_dirs()
    return sorted(FORMS_DIR.glob("*__v*.json"))


def read_json_obj(path: Path) -> dict[str, Any]:
    try:
        return __import__("json").loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to parse {path.name}") from exc


def write_json(path: Path, payload: dict[str, Any]) -> None:
    try:
        path.write_text(__import__("json").dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to write {path.name}") from exc


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/forms", response_model=list[FormSummary])
def list_forms() -> list[FormSummary]:
    ensure_dirs()
    summaries: dict[str, FormSummary] = {}

    for path in list_form_files():
        data = read_json_obj(path)
        form_id = data.get("formId")
        version = data.get("version")
        title = data.get("title")
        if not form_id or not isinstance(version, int):
            continue
        summary = summaries.get(form_id)
        if summary is None:
            summary = FormSummary(formId=form_id, title=title, versions=[])
            summaries[form_id] = summary
        summary.versions.append(version)
        if summary.title is None and title:
            summary.title = title

    for summary in summaries.values():
        summary.versions = sorted(set(summary.versions))

    return sorted(summaries.values(), key=lambda item: item.formId)


@app.get("/api/forms/{form_id}/versions")
def list_versions(form_id: str) -> dict[str, Any]:
    ensure_dirs()
    versions: list[int] = []
    for path in list_form_files():
        data = read_json_obj(path)
        if data.get("formId") == form_id and isinstance(data.get("version"), int):
            versions.append(int(data["version"]))
    if not versions:
        raise HTTPException(status_code=404, detail="Form not found")
    return {"formId": form_id, "versions": sorted(set(versions))}


@app.get("/api/forms/{form_id}/{version}")
def get_form(form_id: str, version: int) -> dict[str, Any]:
    path = form_file_path(form_id, version)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Form version not found")
    data = read_json_obj(path)
    return data


@app.post("/api/forms")
def save_form(payload: FormSaveRequest) -> dict[str, Any]:
    ensure_dirs()
    form_id = payload.formId.strip()
    if not form_id:
        raise HTTPException(status_code=400, detail="formId is required")

    existing_versions: list[int] = []
    for path in list_form_files():
        data = read_json_obj(path)
        if data.get("formId") == form_id and isinstance(data.get("version"), int):
            existing_versions.append(int(data["version"]))

    version = payload.version or (max(existing_versions) + 1 if existing_versions else 1)

    file_path = form_file_path(form_id, version)
    if file_path.exists():
        raise HTTPException(status_code=409, detail="Version already exists")

    stored = {
        "formId": form_id,
        "version": version,
        "title": payload.title,
        "schema": payload.schema,
        "savedAt": datetime.now(timezone.utc).isoformat(),
    }
    write_json(file_path, stored)
    return {"ok": True, "formId": form_id, "version": version}


@app.post("/api/forms/{form_id}/{version}/responses")
def save_response(form_id: str, version: int, payload: ResponseSaveRequest) -> dict[str, Any]:
    ensure_dirs()
    form_path = form_file_path(form_id, version)
    if not form_path.exists():
        raise HTTPException(status_code=404, detail="Form version not found")

    response_dir = RESPONSES_DIR / form_id / f"v{version}"
    response_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    response_path = response_dir / f"response_{timestamp}.json"

    stored = {
        "formId": form_id,
        "version": version,
        "submittedAt": datetime.now(timezone.utc).isoformat(),
        "data": payload.data,
    }
    write_json(response_path, stored)

    return {"ok": True, "file": response_path.name}


@app.get("/api/forms/{form_id}/{version}/responses")
def list_responses(form_id: str, version: int) -> dict[str, Any]:
    response_dir = RESPONSES_DIR / form_id / f"v{version}"
    if not response_dir.exists():
        return {"formId": form_id, "version": version, "responses": []}
    responses = sorted([path.name for path in response_dir.glob("response_*.json")])
    return {"formId": form_id, "version": version, "responses": responses}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
