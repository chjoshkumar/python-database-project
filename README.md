### DevNotes – Full‑Stack Notes App

Simple full‑stack notes app with a React + Vite frontend and FastAPI + SQLAlchemy backend.  
Authentication is token‑based and notes are stored in a SQL database (MySQL via Docker, or local SQLite for quick dev).

---

### Prerequisites

- **Node.js** (LTS recommended)
- **Python 3.10+**
- (Optional) **Docker + Docker Compose** – for running MySQL in containers

---

### Project structure

- `src/` – React app (routing, pages, components, styles)
  - `src/App.tsx` – router + protected routes
  - `src/pages/` – `Login`, `Register`, `Dashboard`, `EditNote`
  - `src/components/Navbar.tsx`
- `backend/` – FastAPI API + SQLAlchemy models
  - `backend/main.py`
  - `backend/requirements.txt`
- `docker-compose.yml` – optional MySQL + backend + frontend stack

---

### Running locally (SQLite – easiest)

1. **Install frontend deps**

   ```bash
   npm install
   ```

2. **Install backend deps**

   ```bash
   cd backend
   pip install -r requirements.txt
   cd ..
   ```

3. **Start backend (FastAPI + SQLite)**

   ```bash
   cd backend
   python main.py
   # API on http://localhost:8000
   ```

4. **Start frontend (Vite)**

   ```bash
   cd ..
   npm run dev
   # App on http://localhost:3000
   ```

---

### Running with MySQL via Docker

1. From the project root:

   ```bash
   docker-compose up --build
   ```

2. This will start:
   - `db` – MySQL (`devnotes` database)
   - `backend` – FastAPI using `DATABASE_URL` pointing to MySQL
   - `frontend` – served on port `3000`

Visit `http://localhost:3000` to use the app.

---

### Using your own MySQL instance (without Docker)

Set `DATABASE_URL` before starting the backend so SQLAlchemy connects to your MySQL server instead of SQLite, for example:

```bash
set DATABASE_URL=mysql+pymysql://user:password@localhost:3306/devnotes  # Windows PowerShell: $env:DATABASE_URL="..."
cd backend
python main.py
```

Make sure the database (`devnotes` here) exists and the user has permission to create tables.

---

### Linting / type‑checking

```bash
npm run lint
```

Runs TypeScript (`tsc --noEmit`) over the React app.
