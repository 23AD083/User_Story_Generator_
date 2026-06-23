# StoryCraft AI - AI-Powered User Story Generator Platform

StoryCraft AI is a full-stack SaaS application that transforms raw business requirements and specifications documents (PDF, DOCX, TXT) into sprint-ready Agile User Stories, Acceptance Criteria, Functional Requirements, Implementation Tasks, and Sprint Plans.

---

## 🛠️ Tech Stack & Prerequisites

- **Frontend**: React, TypeScript, Tailwind CSS v4, PostCSS, Axios, React Query, Recharts, Lucide Icons
- **Backend**: FastAPI, SQLAlchemy, Uvicorn, Celery, Redis, Pytest
- **Database**: PostgreSQL 15 (Docker Mode) or SQLite (Local Mode)
- **NLP/AI**: spaCy (`en_core_web_sm`), NLTK, OpenAI/Gemini SDKs
- **Host Tools**: Node.js (v18+), Python (v3.10+), and Docker Desktop (optional)

---

## 💻 Environment 1: Running Locally (Host Machine)

This mode runs the application directly on your machine without requiring Docker, PostgreSQL, or Redis. It uses a local SQLite file database and runs Celery tasks inline synchronously.

### 1. Backend Setup (FastAPI)
Open a terminal in the `backend/` directory:

```powershell
# Navigate to the backend folder
cd backend

# Create a virtual environment using the Python launcher
py -m venv venv

# Install python requirements and download NLP model files
# (Using the venv paths directly avoids Windows script execution policy restrictions)
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\python.exe -m spacy download en_core_web_sm
.\venv\Scripts\python.exe -m nltk.downloader punkt stopwords

# Set env parameters and launch uvicorn
$env:DATABASE_URL="sqlite:///./storycraft.db"
$env:CELERY_TASK_ALWAYS_EAGER="True"
$env:UPLOAD_DIR="uploads"
.\venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```
The backend API will start listening on **[http://127.0.0.1:8000](http://127.0.0.1:8000)** (docs at `/docs`).

### 2. Frontend Setup (React client)
Open a new terminal in the `frontend/` directory:

```powershell
# Navigate to the frontend folder
cd frontend

# Install node dependencies
npm install

# Set API server destination and start the Vite dev client
$env:VITE_API_UR
L="http://localhost:8000/api/v1"
npm run dev
```
The client portal will start listening on **[http://localhost:5173](http://localhost:5173)**.

---

## 🐳 Environment 2: Running via Docker Compose

This mode bundles all services (PostgreSQL database, Redis message broker, FastAPI API, Celery worker listener, and React client) into a containerized multi-service stack.

### 1. Set AI API Keys (Optional)
If you want to connect real LLMs, set your credentials. If left empty, the application falls back to a rules-based Mock Generator:

```powershell
# PowerShell
$env:GEMINI_API_KEY="your-key"
$env:OPENAI_API_KEY="your-key"
```

### 2. Launch the Stack
Run Docker Compose from the root directory:

```bash
docker-compose up -d --build
```

- **Frontend Portal**: [http://localhost:5173](http://localhost:5173)
- **API Swagger Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

### 3. Run Automated Tests inside Container
Verify that all core logic compiles and passes integration tests:

```bash
docker-compose run -e PYTHONPATH=. --entrypoint pytest backend tests/
```

---

## 📂 Project Structure

```
ai_user_story_generator/
├── backend/
│   ├── app/
│   │   ├── api/          # Routers (Auth, Projects, Requirements, Stories, Sprints, Export, Dashboard)
│   │   ├── core/         # Config, Database Session, Security helpers, Celery configuration
│   │   ├── models/       # SQLAlchemy ORM schemas
│   │   ├── schemas/      # Pydantic validation schemas
│   │   ├── repositories/ # Repository pattern CRUD handlers
│   │   ├── services/     # NLP pipeline, AI service client, Export templates, Local file storage
│   │   ├── main.py       # FastAPI routing bootloader
│   │   └── tasks.py      # Celery task handler
│   ├── tests/            # pytest cases
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # Dashboard Layout wrappers
│   │   ├── context/      # Theme and Auth states
│   │   ├── pages/        # Dashboard, Login, Projects, Requirements, Generator, Planner, Exports
│   │   ├── services/     # Axios client configuration
│   │   ├── App.tsx       # State-based navigation router
│   │   └── main.tsx      # React root mounter
│   ├── Dockerfile
│   ├── tailwind.config.js
│   ├── index.html
│   └── package.json
└── docker-compose.yml
```
