# SurveyJS Form Builder & Fill Demo

Verziózott formok létrehozása és kitöltése SurveyJS-sel, React + Python FastAPI backend.

## Fő komponensek

- **Builder**: Drag-and-drop form építő a SurveyJS Creator felületén. Tudás: mezők húzása, különböző komponensek beállítása, logikai szabályok, validációk, és a teljes séma mentése új verzióként.
- **Fill (kitöltő) oldal**: Választható form és verzió, a szerkesztett séma renderelése SurveyJS Model-lel, valamint a kitöltött válaszok `POST /submissions/submit` végpont felé küldése.
- **Viewer**: A beküldött válaszok listázása, részletes megtekintése, és PDF exportálás a SurveyJS display módban renderelt kitöltésről.
- **Backend fájl alapú tárolás**: A `backend/app/main.py` a verziókat `data/forms/<formKey>/V*.json`, a beküldéseket `data/submissions/<uuid>.json` fájlokba menti, majd ezeket szolgálja ki API végekön keresztül.

## Verziózás részletei

1. **Automatikus verziónév**: Ha a Builder nem küld `version` mezőt, a backend kiszámolja a következő `V1`, `V2`, ... verziót az adott `formKey` alatti fájlok alapján (`get_next_version`).
2. **Metadata**: Minden mentett séma `_metadata` szekciót kap (`version`, `createdAt`, `formKey`), így a Fill oldal és a Viewer mindig hozzáfér a mentés idejéhez és azonosítójához.
3. **Ütközésvédelem**: Ugyanazzal a verziócímmel már létező fájl felülírásakor a backend HTTP 409-es hibát dob, így a mentett verziók immutábilisak maradnak.
4. **Verziók listázása és rendezése**: A `GET /forms/{form_key}/versions` végpont visszaadja a `*.json` fájlok nevét, sorrendben a legfrissebb verzióval kezdve, így a fill oldal mindig a legaktuálisabb verziót tudja betölteni.

> Minden mentés új, történeti verzióként kerül az `data/forms` alá, és az `_metadata` révén könnyen visszakereshető a korábbi állapot.

## Builder, Fill és Viewer folyamata

- **Builder**: A felhasználó megad egy `Form key`-t (pl. `site-survey-checklist`), létrehozza vagy szerkeszti a séma mezőit, majd `Save new version` gombra kattint. A backend a séma mellé beírja a `_metadata` blokkot.
- **Fill oldal**: Lekéri a `GET /forms` listát, megjeleníti a verziókat (`GET /forms/{form_key}/versions`), majd a kiválasztott verziót rendereli SurveyJS Model-lel. A kitöltött adatokat a `POST /submissions/submit` hívással menti, a backend `submissionId`-t ad vissza.
- **Viewer**: A beküldéseket (`GET /submissions`) listázza, a kiválasztott rekordnál betölti a mentett sémát (`GET /forms/{form_key}/versions/{version}`) és a beküldési adatot (`GET /submissions/{id}`), majd SurveyJS display módban jeleníti meg.

## Viewer és export

- **Lista + részletek**: A bal oldali panel a `listSubmissions()` API eredményeit mutatja, formkulcs, verzió és időpont szerint. A kiválasztott beküldést a középső panelban jeleníti meg detail nézetben.
- **Olvasó mód**: A SurveyJS Model `mode = "display"` beállítással csak olvasható nézetet hoz létre, így a válaszok megtekinthetők, de nem szerkeszthetők.
- **PDF exportálás**: A `html2canvas` lefényképezi a SurveyJS DOM-ot, az eredményt `jsPDF`-el A4-es PDF-be menti. Az export gomb automatikusan fájlnevet generál `formKey_version_submissionId` mintára.
- **Hibakezelés**: Ha export vagy lekérés közben hiba történik, a konzolra logolja és egy alert jelzi a felhasználónak a problémát.

## Adattárolás összefoglalva

| Típus | Hely | Megjegyzés |
| --- | --- | --- |
| Form sémák | `data/forms/<formKey>/V?.json` | `_metadata` tartalmazza a verziót, mentés idejét, form kulcsot |
| Kitöltések | `data/submissions/<uuid>.json` | Mentett `submissionId`, `formKey`, `version`, `submittedAtUtc`, `answers` |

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

## Következő lépések

- Draft mentés (félbehagyott kitöltés folytatása)
- Postgres/SQLite integráció
- Authentik SSO integráció
- "Latest default" verzió logika
