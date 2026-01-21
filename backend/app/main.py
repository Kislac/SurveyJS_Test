import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


def get_next_version(form_dir: Path) -> str:
    """Generate next version number (V1, V2, V3, etc.)"""
    versions = []
    for f in form_dir.glob("*.json"):
        stem = f.stem
        if stem.startswith("V") and stem[1:].isdigit():
            versions.append(int(stem[1:]))
    
    next_num = max(versions, default=0) + 1
    return f"V{next_num}"


DATA_DIR = Path(os.getenv("DATA_DIR", "./data")).resolve()
FORMS_DIR = DATA_DIR / "forms"
SUBMISSIONS_DIR = DATA_DIR / "submissions"

FORMS_DIR.mkdir(parents=True, exist_ok=True)
SUBMISSIONS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="SurveyJS File-backed API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # for dev only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SaveFormRequest(BaseModel):
    formKey: str = Field(min_length=1, max_length=200)
    schema: Dict[str, Any]
    version: Optional[str] = None  # if not provided, backend generates


class SaveFormResponse(BaseModel):
    formKey: str
    version: str
    path: str


class FormVersionInfo(BaseModel):
    version: str


class SubmitRequest(BaseModel):
    formKey: str = Field(min_length=1, max_length=200)
    version: str = Field(min_length=1, max_length=200)
    answers: Dict[str, Any]


class SubmitResponse(BaseModel):
    submissionId: str
    path: str


class SubmissionListItem(BaseModel):
    submissionId: str
    formKey: str
    version: str
    submittedAtUtc: str


def _safe_key(key: str) -> str:
    # minimal hardening for filesystem use
    return "".join(c for c in key if c.isalnum() or c in ("-", "_", "."))[:200].strip("._-")


def _form_key_dir(form_key: str, create: bool = True) -> Path:
    safe = _safe_key(form_key)
    if not safe:
        raise HTTPException(status_code=400, detail="Invalid formKey")
    p = FORMS_DIR / safe
    if create:
        p.mkdir(parents=True, exist_ok=True)
    return p


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/forms", response_model=List[str])
def list_forms():
    return sorted([p.name for p in FORMS_DIR.iterdir() if p.is_dir()])


@app.get("/forms/{form_key}/versions", response_model=List[FormVersionInfo])
def list_versions(form_key: str):
    d = _form_key_dir(form_key, create=False)
    if not d.exists():
        return []
    versions = []
    for f in d.glob("*.json"):
        versions.append(FormVersionInfo(version=f.stem))
    versions.sort(key=lambda x: x.version, reverse=True)
    return versions


@app.get("/forms/{form_key}/versions/{version}")
def get_form_version(form_key: str, version: str):
    d = _form_key_dir(form_key, create=False)
    fp = d / f"{version}.json"
    if not fp.exists():
        raise HTTPException(status_code=404, detail="Form version not found")
    return json.loads(fp.read_text(encoding="utf-8"))


@app.post("/forms/save", response_model=SaveFormResponse)
def save_form(req: SaveFormRequest):
    form_dir = _form_key_dir(req.formKey)
    version = req.version or get_next_version(form_dir)
    fp = form_dir / f"{version}.json"

    # Do not overwrite existing version
    if fp.exists():
        raise HTTPException(status_code=409, detail="Version already exists")

    # Add metadata to schema
    schema_with_metadata = {
        **req.schema,
        "_metadata": {
            "version": version,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "formKey": req.formKey
        }
    }

    fp.write_text(json.dumps(schema_with_metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    return SaveFormResponse(formKey=req.formKey, version=version, path=str(fp))


@app.post("/submissions/submit", response_model=SubmitResponse)
def submit(req: SubmitRequest):
    # Ensure form version exists
    form_dir = _form_key_dir(req.formKey)
    fp = form_dir / f"{req.version}.json"
    if not fp.exists():
        raise HTTPException(status_code=404, detail="Form version not found")

    submission_id = str(uuid.uuid4())
    out = {
        "submissionId": submission_id,
        "formKey": req.formKey,
        "version": req.version,
        "submittedAtUtc": datetime.now(timezone.utc).isoformat(),
        "answers": req.answers,
    }
    sp = SUBMISSIONS_DIR / f"{submission_id}.json"
    sp.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    return SubmitResponse(submissionId=submission_id, path=str(sp))


@app.get("/submissions", response_model=List[SubmissionListItem])
def list_submissions():
    submissions = []
    for f in SUBMISSIONS_DIR.glob("*.json"):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            submissions.append(SubmissionListItem(
                submissionId=data.get("submissionId", f.stem),
                formKey=data.get("formKey", "unknown"),
                version=data.get("version", "unknown"),
                submittedAtUtc=data.get("submittedAtUtc", "")
            ))
        except Exception:
            continue
    submissions.sort(key=lambda x: x.submittedAtUtc, reverse=True)
    return submissions


@app.get("/submissions/{submission_id}")
def get_submission(submission_id: str):
    fp = SUBMISSIONS_DIR / f"{submission_id}.json"
    if not fp.exists():
        raise HTTPException(status_code=404, detail="Submission not found")
    return json.loads(fp.read_text(encoding="utf-8"))
