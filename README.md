# SurveyJS Form Builder & Fill Demo

Verziózott formok létrehozása és kitöltése SurveyJS-sel, React + Python FastAPI backend.

## Funkciók

- **Builder**: Drag-and-drop form építő (SurveyJS Creator)
- **Verziózás**: Minden mentés új verzióként kerül tárolásra
- **Kitöltő UI**: Form és verzió kiválasztása, kitöltés, beküldés
- **Fájl alapú tárolás**: JSON sémák és kitöltések a `data/` mappában

## Indítás Docker-rel

```powershell
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/docs

## Indítás lokálisan (fejlesztés)

### Backend
VS Code Task: `Backend: Run locally (uvicorn)` vagy:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### Frontend
VS Code Task: `Frontend: Run locally (vite)` vagy:

```powershell
cd frontend
npm install
npm run dev
```

## Használat

1. **Builder oldal** → Adj meg egy `Form key`-t (pl. "site-survey-checklist")
2. Építsd meg a formot drag-and-drop módon
3. Kattints **Save new version** → automatikus verzió timestamp alapján
4. **Fill oldal** → Válaszd ki a formot és verziót
5. Töltsd ki és küldd be

## Adattárolás

- `data/forms/<formKey>/<version>.json` - Form sémák
- `data/submissions/<uuid>.json` - Kitöltések

## Következő lépések

- Draft mentés (félbehagyott kitöltés folytatása)
- Postgres/SQLite integráció
- Authentik SSO integráció
- "Latest default" verzió logika
