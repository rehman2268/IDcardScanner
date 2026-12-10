# CardScan - Local Setup Guide

CardScan is a two-part application for extracting information from ID cards, reviewing the extracted fields, saving cards in the browser, and exporting saved records.

The application uses local OCR processing. No external API key is required.

## Requirements

- Windows 10 or Windows 11
- Python 3.12 or newer
- Node.js 20 or newer
- npm
- Tesseract OCR 5.x

## 1. Install Tesseract OCR

1. Download the 64-bit Tesseract installer for Windows.
2. Run the installer.
3. Keep the default installation path:

```text
C:\Program Files\Tesseract-OCR\tesseract.exe
```

4. Confirm the installation in PowerShell:

```powershell
tesseract --version
```

If the command is not found, add this folder to the Windows `PATH` environment variable:

```text
C:\Program Files\Tesseract-OCR
```

Restart PowerShell after changing `PATH`.

## 2. Set Up the Backend

Open PowerShell in the project root and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Create `backend/.env` with this content:

```env
APP_USERNAME=demo
APP_PASSWORD=password
JWT_SECRET=replace-with-a-long-random-secret
ENVIRONMENT=development
```

Use a long random value for `JWT_SECRET`. Do not commit `.env` to source control.

Start the backend:

```powershell
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The backend will run at:

```text
http://127.0.0.1:8000
```

## 3. Set Up the Frontend

Open a second PowerShell window in the project root:

```powershell
cd frontend
npm install
```

Create `frontend/.env.local` with:

```env
BACKEND_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Open:

```text
http://localhost:3000
```

Login with the values from `backend/.env`. The example credentials are:

```text
Username: demo
Password: password
```

## 4. Run the Application

Keep both terminals running:

1. Backend terminal: `python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000`
2. Frontend terminal: `npm run dev`
3. Open `http://localhost:3000`
4. Sign in.
5. Upload a JPG, PNG, or WEBP ID card.
6. Review and edit the extracted fields.
7. Select **Save card**.
8. Open **Saved cards** to view, edit, export, or delete cards.

## 5. Run Checks

Backend tests:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest -q
```

Frontend TypeScript check:

```powershell
cd frontend
npm run lint
```

Frontend production build:

```powershell
cd frontend
npm run build
```

## Project Structure

```text
backend/
  auth.py          Authentication and JWT handling
  config.py        Environment configuration
  extractor.py     Local OCR and field extraction
  main.py          FastAPI endpoints
  requirements.txt Python dependencies
  schemas.py       API response models

frontend/
  app/             Pages and application layout
  components/      Reusable UI components
  lib/             API, storage, image, and export helpers
  package.json     Frontend dependencies and scripts
```

## Data Storage

Saved cards are stored locally in the browser using IndexedDB. They remain available on the same browser and device. Clearing browser storage removes saved cards.

## Troubleshooting

### Tesseract is not found

Confirm that this file exists:

```text
C:\Program Files\Tesseract-OCR\tesseract.exe
```

If it exists, add `C:\Program Files\Tesseract-OCR` to the Windows `PATH` and restart the terminal.

### Backend cannot start

Verify that the virtual environment is active and dependencies are installed:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### Frontend cannot reach the backend

Confirm that:

- The backend is running on port 8000.
- `frontend/.env.local` contains the correct `BACKEND_URL`.
- The frontend has been restarted after changing `.env.local`.

### Login fails

Check `APP_USERNAME` and `APP_PASSWORD` in `backend/.env`. Restart the backend after changing the file.

## Security Notes

- Never commit `.env` or `.env.local`.
- Replace the example password and JWT secret before deployment.
- Keep the backend private when using a production deployment.
