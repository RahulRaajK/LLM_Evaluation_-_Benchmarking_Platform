# ⚡ AI LLM Evaluation & Benchmarking Platform

A full-stack application to **test, evaluate, and benchmark LLMs** using multiple metrics. Runs entirely locally with **zero cost** using Ollama.

---

## 🏗 Architecture

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   React + Vite   │────▶│  FastAPI Backend  │────▶│  MySQL Database  │
│   TailwindCSS    │     │  (Python)         │     │  llm_benchmark   │
│   Recharts       │     │                   │     └──────────────────┘
└──────────────────┘     │  ┌─────────────┐  │
                         │  │ Ollama API  │  │     ┌──────────────────┐
                         │  │ (localhost)  │◀─┼────▶│  Ollama Models   │
                         │  └─────────────┘  │     │  llama3, mistral │
                         │  ┌─────────────┐  │     │  deepseek, phi   │
                         │  │ Sentence    │  │     └──────────────────┘
                         │  │ Transformers│  │
                         │  └─────────────┘  │
                         └──────────────────┘
```

## 🚀 Quick Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **MySQL 8.0+** (XAMPP or standalone) — running on `localhost:3306`
- **Ollama** — running on `localhost:11434` with at least one model pulled

### 1. Install Ollama Models
```bash
ollama pull llama3
ollama pull mistral
# Optional: ollama pull deepseek  |  ollama pull phi
```

### 2. Setup Backend
```bash
cd backend
pip install -r requirements.txt
python -m database.init_db        # Creates MySQL database + tables
uvicorn main:app --reload --port 8000
```

### 3. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Open
- **Frontend:** http://localhost:5173
- **API Docs:** http://localhost:8000/docs

---

## 📊 Features

| Feature | Description |
|---|---|
| **Prompt Tester** | Send prompts to multiple models, compare responses with scores |
| **Benchmark Runner** | Batch-test datasets against models with automated evaluation |
| **Hallucination Detector** | Detect fabricated answers using multi-signal analysis |
| **Dataset Manager** | Create, import, and manage benchmark question sets |
| **Results Browser** | Filter and explore all evaluation results |
| **Leaderboard** | Ranked model comparison with radar + bar charts |
| **Dashboard** | Overview stats, recent activity, performance charts |

## 📏 Evaluation Metrics

| Metric | Weight | Method |
|---|---|---|
| Accuracy | 25% | Keyword overlap with expected answer |
| Semantic Similarity | 30% | Cosine similarity via sentence-transformers |
| Hallucination Risk | 20% | Multi-signal: overconfidence, grounding, contradiction, fabrication |
| Completeness | 15% | Concept coverage assessment |
| Relevance | 10% | Prompt-response semantic similarity |

## 🗃 Database Schema

| Table | Key Columns |
|---|---|
| `models` | model_id, model_name, model_type |
| `prompts` | prompt_id, prompt_text, category, expected_answer |
| `responses` | response_id, model_id, prompt_id, response_text, response_time_ms |
| `evaluations` | evaluation_id, response_id, accuracy/similarity/hallucination/completeness/relevance/final scores |
| `datasets` | dataset_id, name, description |
| `dataset_items` | item_id, dataset_id, question, expected_answer, category, difficulty |

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/models/available` | List Ollama models |
| GET | `/api/models/status` | Check Ollama status |
| POST | `/api/run_prompt` | Run prompt on selected models |
| POST | `/api/run_benchmark` | Batch benchmark a dataset |
| GET | `/api/results` | Filtered evaluation results |
| GET | `/api/results/leaderboard` | Model rankings |
| GET | `/api/results/stats` | Dashboard statistics |
| POST | `/api/datasets` | Create dataset |
| POST | `/api/datasets/import` | Import JSON dataset |

## 💰 Cost

**$0** — Everything runs locally using open-source tools.

## 📄 License

MIT
