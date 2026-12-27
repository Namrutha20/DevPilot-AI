# DevPilot AI — AI-Powered Coding Assistant

DevPilot AI is a full-stack developer assistant that can explain source code, review code quality, identify common bug patterns, and suggest improvements.

> **Project status:** Source code and project structure are prepared. Run the setup and verification steps below before describing the application as fully tested or deployed.

## Features

- Four analysis modes: Explain, Code Review, Debug, and Improve
- React-based responsive developer dashboard
- Java Spring Boot REST API
- Python FastAPI analysis service
- Optional OpenAI-compatible LLM integration
- Rule-based local fallback when no LLM key is configured
- Language selector, example snippets, copyable results, and service health status
- Docker Compose configuration and GitHub Actions workflow

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, CSS |
| Backend | Java 17, Spring Boot 3 |
| AI service | Python 3.11+, FastAPI |
| LLM integration | OpenAI-compatible Chat Completions API |
| DevOps | Docker, Docker Compose, GitHub Actions |

## Architecture

```text
React + Vite (5173)
      |
      v
Spring Boot REST API (8080)
      |
      v
Python FastAPI AI service (8000)
      |
      +---- Configured LLM provider (optional)
      |
      +---- Local heuristic fallback
```

## Requirements

For local development:
- Node.js 20+
- Java 17+
- Maven 3.9+
- Python 3.11+

Or use Docker Desktop with Docker Compose.

## Run locally

Open three terminals from the project root.

### 1. Start the Python AI service

**Windows PowerShell**
```powershell
cd ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux**
```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

AI service: `http://localhost:8000`  
Interactive API docs: `http://localhost:8000/docs`

### 2. Start the Spring Boot backend

```bash
cd backend
mvn spring-boot:run
```

Backend: `http://localhost:8080`  
Health endpoint: `http://localhost:8080/api/health`

### 3. Start the React frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

The Vite development server proxies `/api` requests to the Spring Boot backend.

## Enable LLM-powered analysis (optional)

The app works without an API key using its local heuristic fallback. For LLM-backed responses, edit `ai-service/.env`:

```env
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=YOUR_SECRET_API_KEY
LLM_MODEL=gpt-4o-mini
```

Restart the Python service after changing the file.

**Security:** Never place API keys in React code, commit `.env`, or paste a secret key into a public GitHub issue. The repository ignores `.env` files. The `.env.example` file contains placeholders only.

The LLM adapter expects an OpenAI-compatible `POST /chat/completions` endpoint. Check your provider's current model name and API compatibility.

## Run with Docker Compose

From the project root, create a root `.env` file by copying `.env.example`, then add your LLM key if desired.

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Then run:

```bash
docker compose up --build
```

Open `http://localhost:5173`.

The Compose configuration passes the root `.env` values into the AI service. Do not commit the root `.env` file.

## API reference

### `POST /api/analyze`

Request:
```json
{
  "code": "def add(a, b):\n    return a + b",
  "language": "python",
  "mode": "review"
}
```

Supported `mode` values: `explain`, `review`, `debug`, `improve`.

Example response:
```json
{
  "mode": "review",
  "language": "python",
  "result": "Analysis text...",
  "provider": "local"
}
```

### `GET /api/health`

Returns backend and AI-service health information.

## Tests

Python service tests:
```bash
cd ai-service
pip install -r requirements.txt
pytest
```

Frontend production build:
```bash
cd frontend
npm install
npm run build
```

GitHub Actions runs the frontend build and Python tests on pushes and pull requests to `main`.

## Repository structure

```text
DevPilot-AI/
├── .github/workflows/ci.yml
├── ai-service/
│   ├── app/main.py
│   ├── tests/test_main.py
│   ├── .env.example
│   └── requirements.txt
├── backend/
│   ├── src/main/java/com/devpilot/
│   └── pom.xml
├── frontend/
│   ├── src/App.jsx
│   ├── src/styles.css
│   └── package.json
├── .env.example
├── docker-compose.yml
├── .gitignore
└── README.md
```

## GitHub upload

Create a GitHub repository named `DevPilot-AI`, extract this project, and run:

```bash
git init
git add .
git commit -m "Initial DevPilot AI implementation"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/DevPilot-AI.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## Suggested screenshots

After running the application, add genuine screenshots to `docs/screenshots/` and embed them here. Recommended captures:
1. `dashboard.png` — complete dashboard before analysis
2. `code-review.png` — a code review result
3. `debug-analysis.png` — a debugging result

Do not add API keys, personal information, or private source code to screenshots.

## Future enhancements

- User accounts and saved analysis sessions
- Streaming AI responses
- Syntax-highlighted editor
- File and repository-level analysis
- Automated unit-test generation
- Usage limits, audit logs, and deployment monitoring

## Learning note

Understand and be ready to explain the request flow: React UI → Spring Boot REST API → FastAPI AI service → optional LLM provider. The local fallback uses simple pattern checks and is not a full static-analysis engine or proof of correctness.
