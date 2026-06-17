# Customer Support RAG

An AI-powered customer support assistant that answers questions from uploaded PDF documents. Upload support docs (policies, FAQs, shipping info), and the app retrieves relevant passages and generates grounded answers with source citations.

## Features

- **PDF ingestion** - Upload PDFs via drag-and-drop or file picker; documents are chunked and indexed automatically.
- **Semantic search** - FAISS vector store with HuggingFace `all-MiniLM-L6-v2` embeddings finds the most relevant context for each question.
- **Grounded answers** - Google Gemini generates responses strictly from retrieved context, with source file and similarity score shown in the UI.
- **Chat history** - Conversation persists in the browser via `localStorage`.

## Architecture

```mermaid
flowchart LR
  UI[React Frontend :5173] -->|/chat, /upload| API[FastAPI Backend :8000]
  API --> PDFs[(PDF files in data/)]
  API --> FAISS[(FAISS index)]
  API --> Gemini[Gemini API]
```

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, Tailwind CSS |
| Backend | FastAPI, Uvicorn |
| RAG | LangChain, PyPDF, FAISS, sentence-transformers |
| LLM | Google Gemini 2.5 Flash |

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose (recommended), **or**
- Python 3.13+, Node.js 22+, and a [Google AI API key](https://aistudio.google.com/apikey)

## Quick Start (Docker)

1. Clone the repository and create `backend/.env` with your API key:

   ```
   GEMINI_API_KEY=your_api_key_here
   ```

2. Start both services:

   ```bash
   docker compose up --build
   ```

3. Open the app:
   - **Frontend:** http://localhost:5173
   - **Backend API:** http://localhost:8000

## Local Development

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` with your `GEMINI_API_KEY`, then start the server:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

On first run, the backend indexes any PDFs in `backend/data/` and writes a `faiss_index/` directory. Sample documents are included for testing.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The UI expects the API at `http://127.0.0.1:8000`.

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check |
| `POST` | `/chat` | Ask a question. Body: `{ "question": "..." }` |
| `POST` | `/upload` | Upload a PDF (`multipart/form-data`, field: `file`). Rebuilds the vector index. |

**Example chat request:**

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the refund policy?"}'
```

**Example response:**

```json
{
  "answer": "...",
  "source": "refund_policy.pdf",
  "score": 0.42
}
```

## Project Structure

```
customer-support-rag/
  backend/
    main.py           # FastAPI routes
    rag.py            # Embeddings, FAISS, Gemini RAG pipeline
    requirements.txt
    data/             # Uploaded / sample PDFs
    faiss_index/      # Generated vector store (created at runtime)
  frontend/
    src/App.jsx       # Chat UI and PDF upload
  docker-compose.yml
```

## How It Works

1. **Indexing** - PDFs in `backend/data/` are loaded with PyPDF, split into 1000-character chunks (200 overlap), embedded, and stored in a local FAISS index.
2. **Retrieval** - Each question triggers a similarity search (`k=5`) against the index.
3. **Generation** - The top chunks are passed to Gemini with instructions to answer only from the provided context.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Google AI Studio API key for Gemini |

## License

MIT
